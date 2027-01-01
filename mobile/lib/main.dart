import 'dart:async';
import 'dart:io';
import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_localizations/flutter_localizations.dart';
import 'core/player.dart';
import 'core/store.dart';
import 'core/words.dart';
import 'pages/door.dart';
import 'pages/meet.dart';
import 'pages/people.dart';
import 'pages/shell.dart';
import 'pages/story.dart';
import 'ui/glass.dart';
import 'ui/ink.dart';
import 'ui/kit.dart';
import 'ui/theme.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  if (!kIsWeb) unawaited(SystemChrome.setEnabledSystemUIMode(SystemUiMode.edgeToEdge));
  await Future.wait([content.load(), Liquid.ready()]); store.addListener(player.follow); runApp(const App()); await store.start();
  // For pictures on a simulator: which page to open with the made-up family.
  if (demo) { final Widget? at = switch (Platform.environment['OPEN']) { 'person' => const PersonPage('h2-1'), 'chapter' => const ChapterPage(1), 'meet' => const Meet(), _ => null }; if (at != null) unawaited(Future.delayed(const Duration(seconds: 2), () => navKey.currentState?.push(MaterialPageRoute(builder: (_) => at)))); }
}
class App extends StatelessWidget {
  const App({super.key});
  @override Widget build(BuildContext context) => Family(child: Builder(builder: (c) {
    final s = watch(c); final dark = s.dark ?? MediaQuery.platformBrightnessOf(c) == Brightness.dark;
    return InkSpread(child: AnnotatedRegion(value: barsOf(dark), child: MaterialApp(title: 'Bugaje', navigatorKey: navKey, debugShowCheckedModeBanner: false, theme: themeOf(dark), themeAnimationDuration: Duration.zero, supportedLocales: const [Locale('en')], localizationsDelegates: GlobalMaterialLocalizations.delegates,
      builder: (c, child) => MediaQuery(data: MediaQuery.of(c).copyWith(textScaler: MediaQuery.textScalerOf(c).clamp(maxScaleFactor: 1.5)), child: child!), home: const Gate())));
  }));
}
/// Which door this person is standing at.
class Gate extends StatefulWidget { const Gate({super.key}); @override State<Gate> createState() => _GateState(); }
class _GateState extends State<Gate> with WidgetsBindingObserver {
  DateTime _seen = DateTime.now(); Access? _was;
  @override void initState() { super.initState(); WidgetsBinding.instance.addObserver(this); }
  @override void dispose() { WidgetsBinding.instance.removeObserver(this); super.dispose(); }
  @override void didChangeAppLifecycleState(AppLifecycleState s) { if (s == AppLifecycleState.resumed && !demo && DateTime.now().difference(_seen).inMinutes >= 2 && store.access != Access.loading) { _seen = DateTime.now(); unawaited(store.enter()); } }
  @override Widget build(BuildContext context) {
    final a = watch(context).access; if (_was == Access.home && a != Access.home) WidgetsBinding.instance.addPostFrameCallback((_) => navKey.currentState?.popUntil((r) => r.isFirst)); _was = a;
    return AnimatedSwitcher(duration: const Duration(milliseconds: 420), child: switch (a) { Access.loading => const Opening(), Access.out => const Door(), Access.pending => const Waiting(), Access.offline => const Away(), Access.home => store.ready ? const Shell() : const Opening() });
  }
}
