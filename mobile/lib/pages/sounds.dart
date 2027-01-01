import 'dart:async';
import 'dart:io';
import 'dart:math';
import 'package:flutter/material.dart';
import 'package:path_provider/path_provider.dart';
import 'package:record/record.dart';
import '../core/family.dart';
import '../core/media.dart';
import '../core/player.dart';
import '../core/store.dart';
import '../core/words.dart';
import '../ui/glass.dart';
import '../ui/kit.dart';
import '../ui/theme.dart';

/// Puts a recording into use. An older one for the same name, or by the same reader, steps aside first.
Future<bool> useSound(Rec x) async {
  for (final y in store.of('sounds').where((y) => y['id'] != x['id'] && y['live'] == true && y['kind'] == x['kind'] && (x['kind'] == 'name' ? y['person'] == x['person'] : x['kind'] == 'story' && y['chapter'] == x['chapter'] && y['lang'] == x['lang'] && '${y['speaker']}'.toLowerCase() == '${x['speaker']}'.toLowerCase())).toList()) { if (await store.put('sounds', {'id': y['id'], 'live': false}) == null) return false; }
  var pub = x['pub']; if (x['kind'] == 'story' && pub == null) { try { pub = await openSound(x['path']); } catch (e) { debugPrint('$e'); return false; } }
  final ok = await store.put('sounds', {'id': x['id'], 'live': true, 'pub': pub}) != null; if (ok && x['kind'] == 'story') await store.loadPublic(); return ok;
}
Future<void> recordName(BuildContext c, Person p) => navKey.currentState!.push(MaterialPageRoute(fullscreenDialog: true, builder: (_) => Take(person: p)));

/// One recording: speak, listen to it, then keep it or do it again.
class Take extends StatefulWidget { final Person? person; final int? chapter; const Take({super.key, this.person, this.chapter}); @override State<Take> createState() => _TakeState(); }
class _TakeState extends State<Take> with WidgetsBindingObserver {
  final _r = AudioRecorder(); late final _who = TextEditingController(text: widget.person == null ? store.self?.name ?? store.name ?? '' : ''); late bool _ha = widget.person != null || store.ha; String? _file; bool _on = false, _hold = false, _busy = false; double _loud = 0; final _clock = Stopwatch(); Timer? _tick; StreamSubscription? _a; int _secs = 0;
  @override void initState() { super.initState(); WidgetsBinding.instance.addObserver(this); }
  @override void dispose() { WidgetsBinding.instance.removeObserver(this); _tick?.cancel(); _a?.cancel(); _r.dispose(); _who.dispose(); if (_file != null) File(_file!).delete().ignore(); super.dispose(); }
  @override void didChangeAppLifecycleState(AppLifecycleState s) { if (s == AppLifecycleState.paused && _on && !_hold) _pause(); }
  Future<void> _start() async {
    if (!await _r.hasPermission()) { toast(t('Allow the microphone for Bugaje in this phone’s settings.', 'Ba Bugaje izinin makirufo a saitunan wayar.'), bad: true); return; } if (player.playing) player.toggle();
    final f = '${(await getTemporaryDirectory()).path}/${newId()}.m4a'; try { await _r.start(const RecordConfig(encoder: AudioEncoder.aacLc, bitRate: 80000, sampleRate: 44100, numChannels: 1, noiseSuppress: true, autoGain: true, echoCancel: false), path: f); } catch (e) { debugPrint('$e'); toast(t('The microphone could not be opened.', 'An kasa buɗe makirufo.'), bad: true); return; }
    _clock..reset()..start(); _a = _r.onAmplitudeChanged(const Duration(milliseconds: 90)).listen((a) { if (mounted) setState(() => _loud = ((a.current + 48) / 48).clamp(0.0, 1.0)); }); _tick = Timer.periodic(const Duration(seconds: 1), (_) { if (mounted) setState(() {}); if (_clock.elapsed.inMinutes >= 24) _stop(); }); if (mounted) setState(() { _file = f; _on = true; _hold = false; });
  }
  Future<void> _pause() async { _hold ? await _r.resume() : await _r.pause(); _hold ? _clock.start() : _clock.stop(); if (mounted) setState(() { _hold = !_hold; _loud = 0; }); }
  Future<void> _stop() async { _tick?.cancel(); _a?.cancel(); _clock.stop(); final f = await _r.stop(); if (mounted) setState(() { _on = false; _loud = 0; _secs = max(1, _clock.elapsed.inSeconds); _file = f ?? _file; }); }
  Future<void> _keep() async {
    if (widget.person == null && _who.text.trim().isEmpty) { toast(t('Write who is reading.', 'Rubuta wanda yake karatu.'), bad: true); return; } setState(() => _busy = true); var ok = false; try { final path = await putSound(File(_file!)), row = await store.put('sounds', {'kind': widget.person != null ? 'name' : 'story', 'lang': _ha ? 'ha' : 'en', 'person': widget.person?.id, 'chapter': widget.chapter == null ? null : story[widget.chapter!].id, 'speaker': widget.person != null ? store.name ?? '' : _who.text.trim(), 'path': path, 'secs': _secs}); if (row == null) { await dropSound(path); } else { ok = store.admin ? await useSound(row) : true; } } catch (e) { debugPrint('$e'); }
    if (!mounted) return; setState(() => _busy = false); if (await say(Future.value(ok), store.admin ? t('Saved and in use', 'An adana, ana amfani da shi') : t('Sent. The super admin will listen first.', 'An aika. Babban mai kula zai fara saurara.')) && mounted) Navigator.pop(context);
  }
  @override Widget build(BuildContext context) {
    final i = context.ink, th = Theme.of(context).textTheme, c = widget.chapter == null ? null : story[widget.chapter!], got = !_on && _file != null, pad = MediaQuery.viewPaddingOf(context);
    return PopScope(canPop: !_on && !got, onPopInvokedWithResult: (done, _) async { if (done) return; if (await sure(context, t('Leave without keeping it?', 'Ka fita ba tare da adanawa ba?'), t('This recording will be lost.', 'Za a rasa wannan naɗi.'), t('Leave', 'Fita')) && context.mounted) { if (_on) await _stop(); if (mounted) setState(() => _file = null); await Future<void>.delayed(Duration.zero); if (context.mounted) Navigator.pop(context); } }, child: Scaffold(body: Column(children: [Expanded(child: ListView(padding: EdgeInsets.fromLTRB(22, pad.top + 10, 22, 24), children: [Row(children: [GlassButton(icon: Icons.close_rounded, symbol: 'xmark', label: t('Close', 'Rufe'), onTap: () => Navigator.maybePop(context))]), const SizedBox(height: 18), Text(widget.person?.name ?? c!.name, style: th.headlineMedium), const SizedBox(height: 12),
      if (c == null) Text(t('Say the full name once, slowly and clearly, the way the family says it.', 'Faɗi cikakken suna sau ɗaya, a hankali, yadda iyali suke faɗa.'), style: th.bodyLarge!.copyWith(color: i.text2)) else ...[if (!_on) ...[Field(t('Who is reading', 'Wanda yake karatu'), c: _who), const SizedBox(height: 12), Seg(items: const [(true, 'Hausa'), (false, 'English')], value: _ha, onTap: (v) => setState(() => _ha = v)), const SizedBox(height: 20)], for (final p in c.p) Padding(padding: const EdgeInsets.only(bottom: 18), child: Text(_ha ? p.ha : p.en, style: const TextStyle(fontFamily: book, fontSize: 22, height: 1.52)))]])),
      Container(padding: EdgeInsets.fromLTRB(22, 16, 22, pad.bottom + 16), decoration: BoxDecoration(color: i.solid, borderRadius: const BorderRadius.vertical(top: Radius.circular(30))), child: Column(mainAxisSize: MainAxisSize.min, children: [if (_on) Padding(padding: const EdgeInsets.only(bottom: 14), child: Row(children: [Text(clock(_clock.elapsed), style: th.titleLarge!.copyWith(fontFeatures: const [FontFeature.tabularFigures()])), const SizedBox(width: 16), Expanded(child: ClipRRect(borderRadius: BorderRadius.circular(9), child: LinearProgressIndicator(value: _loud, minHeight: 9, color: _loud > 0.97 ? const Color(0xffd0453a) : const Color(0xff0f7a55), backgroundColor: i.fill2)))])),
        if (_on) Row(children: [Expanded(child: Btn(_hold ? t('Go on', 'Ci gaba') : t('Pause', 'Dakata'), wide: true, icon: _hold ? Icons.mic_rounded : Icons.pause_rounded, onTap: _pause)), const SizedBox(width: 10), Expanded(child: Btn(t('Finish', 'Gama'), kind: Kind.solid, wide: true, icon: Icons.stop_rounded, onTap: _stop))]) else if (got) ...[Row(children: [Expanded(child: Btn('${t('Listen', 'Saurara')}, ${clock(Duration(seconds: _secs))}', wide: true, icon: Icons.play_arrow_rounded, onTap: () => hear(Uri.file(_file!).toString()))), const SizedBox(width: 10), Expanded(child: Btn(t('Again', 'Sake'), wide: true, icon: Icons.replay_rounded, onTap: _busy ? null : () { File(_file!).delete().ignore(); _start(); }))]), const SizedBox(height: 10), Btn(_busy ? t('Saving', 'Ana adanawa') : t('Save this recording', 'Adana wannan naɗi'), kind: Kind.solid, wide: true, onTap: _busy ? null : _keep)] else Btn(t('Start recording', 'Fara naɗawa'), kind: Kind.solid, wide: true, icon: Icons.mic_rounded, onTap: _start)]))])));
  }
}
/// Names and chapters in the family's own voices. The super admin listens before anyone else hears them.
class Sounds extends StatelessWidget {
  const Sounds({super.key});
  @override Widget build(BuildContext context) {
    final s = watch(context), th = Theme.of(context).textTheme, l = s.of('sounds'), wait = l.where((x) => x['live'] != true && (s.admin || x['by_user'] == s.uid)).toList(), live = l.where((x) => x['live'] == true).toList(); String what(Rec x) => x['kind'] == 'name' ? s.ix[x['person']]?.name ?? '' : story.where((c) => c.id == x['chapter']).firstOrNull?.name ?? '${x['title'] ?? x['chapter'] ?? ''}'; Future<void> play(Rec x) async { try { await hear(await soundUrl(x['path'])); } catch (_) { toast(t('The sound could not be reached. Check your internet.', 'An kasa samun sauti. Duba intanet.'), bad: true); } }
    Future<bool> drop(Rec x) async { final y = await s.drop('sounds', x['id']); if (y) { await dropSound(x['path']); if (x['pub'] != null) await s.loadPublic(); } return y; }
    return Leaf(title: t('Voices', 'Muryoyi'), under: Text(t('Read a chapter of the story, or say a name from that person’s page. Long recordings of the whole story are easiest to add on the website.', 'Karanta babi na tarihi, ko ka faɗi suna daga shafin mutumin. Dogon naɗi na duk tarihin ya fi sauƙin ƙarawa a shafin yanar gizo.'), style: th.bodyLarge!.copyWith(color: context.ink.text2)), children: [
      if (wait.isNotEmpty) Padding(padding: const EdgeInsets.only(bottom: 8), child: Text(t('Waiting to be heard', 'Ana jiran a saurara'), style: th.titleLarge)), for (final x in wait) Panel(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [Text(what(x), style: th.titleMedium), Text('${x['speaker']}, ${clock(Duration(seconds: ((x['secs'] ?? 0) as num).round()))}', style: th.bodySmall), const SizedBox(height: 12), Wrap(spacing: 8, runSpacing: 8, children: [Btn(t('Listen', 'Saurara'), small: true, icon: Icons.play_arrow_rounded, onTap: () => play(x)), if (s.admin) Btn(t('Use it', 'Yi amfani da shi'), small: true, kind: Kind.solid, onTap: () => say(useSound(x), t('In use', 'Ana amfani da shi'))), Btn(t('Remove', 'Cire'), small: true, kind: Kind.red, onTap: () async { if (await sure(context, t('Remove this recording?', 'A cire wannan naɗi?'), what(x), t('Remove', 'Cire'))) await say(drop(x), t('Removed', 'An cire')); })])])),
      if (s.write) Lines(title: t('Read a chapter', 'Karanta babi'), children: [for (final (k, c) in story.indexed) Line(c.name, sub: [for (final x in live) if (x['chapter'] == c.id) '${x['speaker']}'].toSet().join(', '), right: const Icon(Icons.mic_none_rounded), onTap: () => navKey.currentState!.push(MaterialPageRoute(fullscreenDialog: true, builder: (_) => Take(chapter: k))))])]);
  }
}
