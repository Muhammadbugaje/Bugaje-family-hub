import 'dart:async';
import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:webview_flutter/webview_flutter.dart';
import '../core/store.dart';
import '../core/words.dart';
import '../ui/glass.dart';
import '../ui/kit.dart';
import '../ui/theme.dart' hide Ink;
import '../ui/theme.dart' as th show Ink;
import 'people.dart' show out;

/// The few pages that stay on the website, such as the tree in 3D, the film and the book studio. Whoever is signed in
/// here is signed in there. Only a short pass is handed over, and it is wiped when the page is closed.
class Web extends StatefulWidget { final String path, title; final bool dark; const Web(this.path, {super.key, required this.title, this.dark = false}); @override State<Web> createState() => _WebState(); }
class _WebState extends State<Web> {
  static const _key = 'sb-tduiatuxqnccklxorzxe-auth-token'; static final _home = Uri.parse(site);
  WebViewController? _c; bool _in = false, _bad = false; StreamSubscription? _a; bool _gone = false;
  @override void initState() { super.initState(); if (demo) return; _a = db.auth.onAuthStateChange.listen((e) { if (_in) _c?.runJavaScript(_pass()).catchError((_) {}); }, onError: (_) {});
    _c = WebViewController(onPermissionRequest: (r) => r.grant())..setJavaScriptMode(JavaScriptMode.unrestricted)..setBackgroundColor(widget.dark ? const Color(0xff070918) : (store.dark ?? false ? th.Ink.night : th.Ink.light).ground)
      ..setNavigationDelegate(NavigationDelegate(onPageFinished: (_) => _first(), onWebResourceError: (e) { if (e.isForMainFrame ?? true) setState(() => _bad = true); }, onNavigationRequest: (r) { final u = Uri.tryParse(r.url); if (!r.isMainFrame || u == null || u.host == _home.host || u.scheme == 'about' || u.scheme == 'blob') return NavigationDecision.navigate; out(r.url); return NavigationDecision.prevent; }));
    _open(); }
  Future<void> _open() async { final s = db.auth.currentSession; if (s != null && s.isExpired) { try { await db.auth.refreshSession(); } catch (_) {} } if (!_gone) await _c!.loadRequest(_home.replace(path: '/app.html')); }
  /// The website is given the pass for this hour but never the key that renews it, so it cannot sign the app out.
  String _pass() { final s = db.auth.currentSession; final day = DateTime.now().add(const Duration(days: 30)).millisecondsSinceEpoch ~/ 1000; return s == null ? '' : 'localStorage.setItem(${jsonEncode(_key)}, ${jsonEncode(jsonEncode({'access_token': s.accessToken, 'refresh_token': 'app', 'token_type': 'bearer', 'expires_in': 2592000, 'expires_at': day, 'user': s.user.toJson()}))});'; }
  Future<void> _first() async { if (_in || _gone || _bad) return; _in = true; final dark = store.dark ?? (WidgetsBinding.instance.platformDispatcher.platformBrightness == Brightness.dark); final hub = 'var k="bugaje.hub.v2",o={state:{},version:0};try{o=JSON.parse(localStorage.getItem(k))||o}catch(e){}o.state=Object.assign(o.state||{},{lang:${jsonEncode(store.ha ? 'ha' : 'en')},themeOwn:${jsonEncode(dark ? 'dark' : 'light')}});localStorage.setItem(k,JSON.stringify(o));'; try { await _c!.runJavaScript('${_pass()}localStorage.setItem("bugaje.inapp","1");$hub location.replace(${jsonEncode(widget.path)});'); } catch (_) { _in = false; } if (mounted) setState(() {}); }
  void _again() { setState(() { _bad = false; _in = false; }); _open(); }
  @override void dispose() { _gone = true; _a?.cancel(); final c = _c; if (c != null) { unawaited(() async { try { await c.runJavaScript('localStorage.removeItem(${jsonEncode(_key)})'); await c.loadRequest(Uri.parse('about:blank')); await c.clearLocalStorage(); } catch (_) {} }()); } super.dispose(); }
  @override Widget build(BuildContext context) {
    final i = context.ink, pad = MediaQuery.viewPaddingOf(context), ink = widget.dark ? Colors.white : i.text; return PopScope(canPop: false, onPopInvokedWithResult: (done, _) async { if (done) return; final n = Navigator.of(context); if (_in && !_bad && await (_c?.canGoBack() ?? Future.value(false))) { await _c!.goBack(); } else { n.pop(); } }, child: Scaffold(backgroundColor: widget.dark ? const Color(0xff070918) : i.ground, body: Column(children: [
      Padding(padding: EdgeInsets.fromLTRB(16, pad.top + 6, 16, 8), child: Row(children: [GlassButton(icon: Icons.close_rounded, symbol: 'xmark', label: t('Close', 'Rufe'), clear: widget.dark, onTap: () => Navigator.of(context).pop()), const SizedBox(width: 12), Expanded(child: Text(widget.title, maxLines: 1, overflow: TextOverflow.ellipsis, textAlign: TextAlign.center, style: Theme.of(context).textTheme.titleMedium!.copyWith(color: ink))), const SizedBox(width: 12), GlassButton(icon: Icons.open_in_browser_rounded, symbol: 'safari', label: t('Open in the browser', 'Buɗe a burauza'), clear: widget.dark, onTap: () => out('$site${widget.path}'))])),
      Expanded(child: _bad || _c == null ? Padding(padding: const EdgeInsets.all(20), child: nothing(context, t('This page needs the internet, and it could not be reached.', 'Wannan shafi na bukatar intanet, kuma an kasa isa gare shi.'), act: _c == null ? null : Btn(t('Try again', 'Sake gwadawa'), kind: Kind.solid, small: true, onTap: _again))) : Stack(children: [WebViewWidget(controller: _c!), if (!_in) Center(child: CircularProgressIndicator(color: i.accent))]))])));
  }
}
