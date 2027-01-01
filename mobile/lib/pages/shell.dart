import 'package:flutter/material.dart';
import '../core/family.dart';
import '../core/player.dart';
import '../core/store.dart';
import '../core/words.dart';
import '../ui/glass.dart';
import '../ui/kit.dart';
import '../ui/theme.dart';
import 'home.dart';
import 'learn.dart';
import 'more.dart';
import 'people.dart';
import 'story.dart';

final shellKey = GlobalKey<ShellState>();
/// Five places, each keeping where you were in it, with the bar and the reader floating over them.
class Shell extends StatefulWidget { const Shell({super.key}); @override State<Shell> createState() => ShellState(); }
class ShellState extends State<Shell> {
  int at = 0; final _nav = List.generate(5, (_) => GlobalKey<NavigatorState>()); final _seen = <int>{0};
  void open(int k) { if (k == at) { _nav[k].currentState?.popUntil((r) => r.isFirst); } setState(() { at = k; _seen.add(k); }); }
  static ShellState? of(BuildContext c) => c.findAncestorStateOfType<ShellState>();
  @override Widget build(BuildContext context) {
    final s = watch(context), pad = MediaQuery.viewPaddingOf(context), low = MediaQuery.viewInsetsOf(context).bottom;
    const first = [Home(), People(), StoryPage(tabbed: true), Learn(), More()];
    final tabs = <Tab1>[(icon: Icons.home_outlined, on: Icons.home_rounded, symbol: 'house', name: t('Home', 'Gida')), (icon: Icons.people_outline_rounded, on: Icons.people_rounded, symbol: 'person.2', name: t('People', 'Mutane')), (icon: Icons.auto_stories_outlined, on: Icons.auto_stories_rounded, symbol: 'book', name: t('Story', 'Tarihi')), (icon: Icons.school_outlined, on: Icons.school_rounded, symbol: 'graduationcap', name: t('Learn', 'Koyo')), (icon: Icons.grid_view_outlined, on: Icons.grid_view_rounded, symbol: 'square.grid.2x2', name: t('More', 'Ƙari'))];
    return PopScope(canPop: false, onPopInvokedWithResult: (done, _) async { if (done) return; final n = _nav[at].currentState!; if (n.canPop()) { await n.maybePop(); } else if (at != 0) { open(0); } else if (context.mounted) { Navigator.of(context).maybePop(); } },
      child: Scaffold(resizeToAvoidBottomInset: false, body: Stack(children: [
        Positioned.fill(child: IndexedStack(index: at, children: [for (var k = 0; k < 5; k++) _seen.contains(k) ? TickerMode(enabled: k == at, child: HeroControllerScope.none(child: Navigator(key: _nav[k], onGenerateRoute: (_) => MaterialPageRoute(builder: (_) => first[k])))) : const SizedBox()])),
        if (low == 0) Positioned(left: 0, right: 0, bottom: 0, height: pad.bottom + 92, child: IgnorePointer(child: DecoratedBox(decoration: BoxDecoration(gradient: LinearGradient(begin: Alignment.bottomCenter, end: Alignment.topCenter, colors: [context.ink.ground.withValues(alpha: 0.82), context.ink.ground.withValues(alpha: 0)]))))),
        if (low == 0) Positioned(left: 0, right: 0, bottom: pad.bottom > 20 ? pad.bottom - 6 : 12, child: Center(child: ConstrainedBox(constraints: const BoxConstraints(maxWidth: 520), child: Padding(padding: const EdgeInsets.symmetric(horizontal: 16), child: Column(mainAxisSize: MainAxisSize.min, children: [const Reader(), GlassTabs(tabs: tabs, at: at, onTap: open, badge: s.approve ? s.waiting - s.of('questions').where((q) => q['answer'] == null).length + s.members.where((m) => m['role'] == 'pending').length : 0)])))))
      ])));
  }
}
/// What is being read aloud now. Touch it to follow the words.
class Reader extends StatelessWidget {
  const Reader({super.key});
  @override Widget build(BuildContext context) => ListenableBuilder(listenable: player, builder: (context, _) {
    final i = context.ink; if (!player.shown || player.ch >= story.length) return const SizedBox(width: double.infinity); final c = story[player.ch], k = player.length.inMilliseconds == 0 ? 0.0 : (player.at.inMilliseconds / player.length.inMilliseconds).clamp(0.0, 1.0);
    return Padding(padding: const EdgeInsets.only(bottom: 10), child: Press(to: 0.98, onTap: () => navKey.currentState!.push(MaterialPageRoute(builder: (_) => ChapterPage(player.ch))), child: Glass(radius: 29, child: SizedBox(height: 58, child: Stack(children: [Positioned(left: 24, right: 24, bottom: 4, child: ClipRRect(borderRadius: BorderRadius.circular(9), child: LinearProgressIndicator(value: k, minHeight: 2.5, backgroundColor: Colors.transparent, color: i.accent))), Row(children: [const SizedBox(width: 8), ClipRRect(borderRadius: BorderRadius.circular(21), child: Shot(chapterPic(c), width: 42, height: 42)), const SizedBox(width: 12), Expanded(child: Column(mainAxisAlignment: MainAxisAlignment.center, crossAxisAlignment: CrossAxisAlignment.start, children: [Text(c.name, maxLines: 1, overflow: TextOverflow.ellipsis, style: Theme.of(context).textTheme.titleMedium!.copyWith(fontSize: 15.5)), Text(player.error ? t('The sound could not be reached', 'An kasa samun sauti') : player.stale ? t('These words changed after they were read', 'An canja kalmomin bayan an karanta') : player.reader, maxLines: 1, overflow: TextOverflow.ellipsis, style: Theme.of(context).textTheme.bodySmall!.copyWith(fontSize: 13))])), IconButton(onPressed: player.toggle, tooltip: player.playing ? t('Pause', 'Dakata') : t('Play', 'Kunna'), icon: player.busy ? SizedBox.square(dimension: 20, child: CircularProgressIndicator(strokeWidth: 2.2, color: i.text)) : Icon(player.playing ? Icons.pause_rounded : Icons.play_arrow_rounded, size: 30, color: i.text)), IconButton(onPressed: player.stop, tooltip: t('Close', 'Rufe'), icon: Icon(Icons.close_rounded, color: i.text2)), const SizedBox(width: 4)])])))));
  });
}
/// Opens a person wherever it is asked for.
Future<void> openPerson(BuildContext c, Person p) => go(c, PersonPage(p.id));
Widget personPage(Person p) => PersonPage(p.id);
