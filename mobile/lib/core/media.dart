/// Pictures and recordings. Family ones are private: an address such as "family:abc.webp" is swapped for a link that works for six hours.
library;

import 'dart:async';
import 'dart:io';
import 'dart:math';
import 'package:flutter/foundation.dart';
import 'package:image/image.dart' as img;
import 'package:supabase_flutter/supabase_flutter.dart' show FileOptions;
import 'store.dart';
import 'words.dart';

final _got = <String, ({String url, DateTime at})>{}; final _wait = <String, Completer<String?>>{}; var _queue = <String>[];
String _inside(String src, bool tiny) { final p = src.substring(7); return tiny ? p.replaceFirstMapped(RegExp(r'\.(jpg|webp)$'), (m) => '-s.${m[1]}') : p; }
String? shotNow(String src, {bool tiny = false}) {
  if (!src.startsWith('family:')) return src.startsWith('/') ? pic(src) : src.replaceFirstMapped(RegExp(r'^(https://res\.cloudinary\.com/[^/]+/image/upload/)(?!f_)'), (m) => '${m[1]}f_auto,q_auto,c_limit,w_${tiny ? 320 : 1600}/');
  final g = _got[_inside(src, tiny)]; return g != null && DateTime.now().difference(g.at).inHours < 5 ? g.url : null;
}
/// Many faces are asked for at once, so they are gathered into one question.
Future<String?> shot(String src, {bool tiny = false}) {
  final now = shotNow(src, tiny: tiny); if (now != null || demo) return Future.value(now); final p = _inside(src, tiny); final w = _wait[p]; if (w != null) return w.future;
  final c = _wait[p] = Completer<String?>(); if (_queue.isEmpty) Timer(const Duration(milliseconds: 24), _ask); _queue.add(p); return c.future;
}
Future<void> _ask() async {
  final list = _queue; _queue = [];
  for (var i = 0; i < list.length; i += 100) {
    final a = list.sublist(i, min(list.length, i + 100));
    try { final r = await db.storage.from('family').createSignedUrls(a, 21600); for (final x in r) { _got[x.path] = (url: x.signedUrl, at: DateTime.now()); } } catch (e) { debugPrint('$e'); }
    for (final p in a) { _wait.remove(p)?.complete(_got[p]?.url); }
  }
}
final _sounds = <String, ({String url, DateTime at})>{};
Future<String> soundUrl(String path) async { final k = _sounds[path]; if (k != null && DateTime.now().difference(k.at).inMinutes < 50) return k.url; final u = await db.storage.from('sounds').createSignedUrl(path, 3600); _sounds[path] = (url: u, at: DateTime.now()); return u; }

String newId() { final r = Random.secure(); String h(int n) => List.generate(n, (_) => r.nextInt(16).toRadixString(16)).join(); return '${h(8)}-${h(4)}-4${h(3)}-a${h(3)}-${h(12)}'; }
({Uint8List big, Uint8List low, int w, int h}) _two(Uint8List b) { var x = img.bakeOrientation(img.decodeImage(b)!); img.Image to(int n) => max(x.width, x.height) <= n ? x : x.width >= x.height ? img.copyResize(x, width: n, interpolation: img.Interpolation.average) : img.copyResize(x, height: n, interpolation: img.Interpolation.average); final a = to(1900), s = to(300); return (big: img.encodeJpg(a, quality: 86), low: img.encodeJpg(s, quality: 80), w: a.width, h: a.height); }
/// Puts a photograph on the family's private shelf, as a large and a small copy. Where and when it was taken is not sent.
Future<({String path, int w, int h})> putFamily(Uint8List bytes) async {
  final x = await compute(_two, bytes), id = newId(); const o = FileOptions(contentType: 'image/jpeg', cacheControl: '31536000');
  await db.storage.from('family').uploadBinary('$id.jpg', x.big, fileOptions: o); await db.storage.from('family').uploadBinary('$id-s.jpg', x.low, fileOptions: o);
  return (path: 'family:$id.jpg', w: x.w, h: x.h);
}
Future<String> putSound(File f) async { final p = '${newId()}.m4a'; await db.storage.from('sounds').upload(p, f, fileOptions: const FileOptions(contentType: 'audio/mp4', cacheControl: '31536000')); return p; }
/// A reading of the story is copied to the open shelf, because visitors have no account.
Future<String> openSound(String path) async { final b = await db.storage.from('sounds').download(path), to = 'voices/$path'; await db.storage.from('site').uploadBinary(to, b, fileOptions: FileOptions(contentType: path.endsWith('.mp3') ? 'audio/mpeg' : 'audio/mp4', cacheControl: '31536000', upsert: true)); return db.storage.from('site').getPublicUrl(to); }
Future<void> dropSound(String path) async { try { await db.storage.from('sounds').remove([path]); } catch (_) {} }
