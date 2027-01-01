/// The voice that reads the story. Real relatives come first where they have read a chapter; a made voice fills in the rest.
library;

import 'dart:async';
import 'dart:convert';
import 'package:audio_session/audio_session.dart';
import 'package:flutter/foundation.dart';
import 'package:http/http.dart' as http;
import 'package:just_audio/just_audio.dart';
import 'store.dart';
import 'words.dart';

const voices = [(id: 'garba', ha: true, name: 'Malam Garba', en: 'Hausa, a man’s voice', hausa: 'Hausa, muryar namiji'), (id: 'asabe', ha: true, name: 'Malama Asabe', en: 'Hausa, a woman’s voice', hausa: 'Hausa, muryar mace'), (id: 'alan', ha: false, name: 'Alan', en: 'English, a man’s voice', hausa: 'Turanci, muryar namiji')];
/// People of the family who have read the story in the language that is on, and how many chapters each has read.
List<({String id, String name, int n})> narrators() { final l = store.ha ? 'ha' : 'en', r = store.readings.where((x) => x['lang'] == l).toList(); return [for (final s in r.map((x) => x['speaker'] as String).toSet()) (id: 'by:$s', name: s, n: r.where((x) => x['speaker'] == s).length)]; }
List<String> sentences(String s) => s.split(RegExp(r'(?<=[.!?:])\s+')).where((x) => x.isNotEmpty).toList();

class Player extends ChangeNotifier {
  AudioPlayer? _a; final _marks = <String, Map>{}; List<List>? _cur; int _run = 0; bool _ha = false; String _voice = '';
  int ch = 0, para = -2, sent = 0; bool shown = false, playing = false, error = false, stale = false, busy = false; Duration at = Duration.zero, length = Duration.zero; String reader = '';
  AudioPlayer get _el {
    if (_a != null) return _a!;
    final a = _a = AudioPlayer(); unawaited(AudioSession.instance.then((s) => s.configure(const AudioSessionConfiguration.speech())));
    a.positionStream.listen((p) { at = p; final s = p.inMilliseconds / 1000; if (_cur != null) { var x = para, y = sent; for (final m in _cur!) { if ((m[2] as num) <= s + 0.05) { x = m[0]; y = m[1]; } else { break; } } if (x != para && x >= 0) store.setHeard(ch, x); para = x; sent = y; } notifyListeners(); });
    a.durationStream.listen((d) { length = d ?? Duration.zero; notifyListeners(); });
    a.playerStateStream.listen((s) { playing = s.playing && s.processingState != ProcessingState.completed; if (s.processingState == ProcessingState.completed && s.playing) { a.pause(); if (ch < story.length - 1) { play(ch + 1); } else { stop(); } } notifyListeners(); });
    return a;
  }
  /// The made voice only fits the words it was made from. Small corrections are fine, a rewritten chapter is not.
  bool _fits(Chapter c) { final o = content.story.where((x) => x.id == c.id).firstOrNull; if (o == null) return false; final a = c.words(store.ha), b = o.words(store.ha); return a == b || ((a.length - b.length).abs() < b.length * 0.04 && o.p.length == c.p.length); }
  Future<void> play([int? chapter, int? p, int s = 0]) async {
    final my = ++_run, n = chapter ?? ch; if (n < 0 || n >= story.length) return; final c = story[n], a = _el, lang = store.ha ? 'ha' : 'en', want = store.voice[lang]!; _ha = store.ha; _voice = want;
    ch = n; shown = true; error = stale = false; busy = true; para = -2; sent = 0; at = Duration.zero; notifyListeners();
    final own = want.startsWith('by:') ? store.readings.where((x) => x['lang'] == lang && x['chapter'] == c.id && x['speaker'] == want.substring(3)).firstOrNull : null;
    final v = voices.any((x) => x.id == want && x.ha == store.ha) ? want : voices.firstWhere((x) => x.ha == store.ha).id; reader = own != null ? want.substring(3) : voices.firstWhere((x) => x.id == v).name;
    if (own == null && !_fits(c)) { await a.pause(); stale = true; busy = false; notifyListeners(); return; }
    Map? m; if (own == null) { if (_marks[v] == null) { try { _marks[v] = jsonDecode(utf8.decode((await http.get(Uri.parse('$site/narration/$v/marks.json'))).bodyBytes)); } catch (_) {} } m = _marks[v]?[c.id]; }
    if (my != _run) return; _cur = (m?['m'] as List?)?.cast<List>();
    final from = p == null || _cur == null ? 0.0 : ((_cur!.where((x) => x[0] == p && x[1] == s).firstOrNull ?? _cur!.where((x) => x[0] == p).firstOrNull)?[2] ?? 0).toDouble();
    try { await a.setUrl(own?['url'] ?? '$site/narration/$v/${c.id}.mp3', initialPosition: Duration(milliseconds: (from * 1000).round())); if (my != _run) return; await a.setSpeed(store.rate); busy = false; notifyListeners(); unawaited(a.play()); } on PlayerInterruptedException { /* another chapter was chosen */ } catch (e) { if (my == _run) { busy = false; error = true; notifyListeners(); } }
  }
  void toggle() { final a = _a; if (a == null || !shown || error || stale) { play(); } else { a.playing ? a.pause() : a.play(); } }
  void stop() { _run++; _a?.stop(); shown = playing = false; para = -2; notifyListeners(); }
  void seek(Duration d) => _a?.seek(d);
  void rate(double r) { store.setRate(r); _a?.setSpeed(r); notifyListeners(); }
  /// A new language or voice carries on from the same paragraph.
  void follow() { if (shown && (store.ha != _ha || store.voice[store.ha ? 'ha' : 'en'] != _voice)) { final was = playing; final p = para < 0 ? 0 : para; if (was) { play(ch, p); } else { stop(); } } }
}
final player = Player();
/// Short recordings, such as how a name is said, never take the place of the story.
final _one = AudioPlayer();
Future<void> hear(String url) async { player.playing ? player.toggle() : null; await _one.setUrl(url); await _one.play(); }
