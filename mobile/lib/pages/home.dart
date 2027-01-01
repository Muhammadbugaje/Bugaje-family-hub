import 'package:flutter/material.dart';
import '../core/family.dart';
import '../core/player.dart';
import '../core/store.dart';
import '../core/words.dart';
import '../ui/glass.dart';
import '../ui/kit.dart';
import '../ui/theme.dart';
import 'account.dart';
import 'family.dart';
import 'houses.dart';
import 'keeper.dart';
import 'learn.dart';
import 'meet.dart';
import 'photos.dart';
import 'related.dart';
import 'shell.dart';
import 'story.dart';
import 'tree.dart';

class Home extends StatelessWidget {
  const Home({super.key});
  @override Widget build(BuildContext context) {
    final s = watch(context), i = context.ink, th = Theme.of(context).textTheme, me = s.self, h = DateTime.now().hour, hi = h < 12 ? t('Good morning', 'Barka da safiya') : h < 16 ? t('Good afternoon', 'Barka da rana') : t('Good evening', 'Barka da yamma');
    final today = iso(DateTime.now()), news = s.of('notices').where((n) => n['until'] == null || '${n['until']}'.compareTo(today) >= 0).take(3).toList(), soon = s.of('gatherings').where((g) => '${g['date']}'.compareTo(today) >= 0).firstOrNull, asks = s.of('changes').where((c) => s.approve && c['status'] == 'waiting' && (s.admin || c['by_user'] != s.uid)).length, door = s.members.where((m) => m['role'] == 'pending').length;
    final hello = s.of('knows').where((k) => k['state'] == 'hello' && k['user_id'] != s.uid).length;
    final doors = <(String, IconData, Color, Widget)>[(t('The tree', 'Bishiya'), Icons.account_tree_rounded, leaf, const TreePage()), (t('Houses', 'Gidaje'), Icons.other_houses_rounded, clay, const Houses()), (t('Get to know', 'Mu san juna'), Icons.waving_hand_rounded, const Color(0xff6a3d8f), const Meet()), (t('How we are related', 'Dangantakarmu'), Icons.call_split_rounded, const Color(0xff1d3579), const Related()), (t('Photographs', 'Hotuna'), Icons.photo_library_rounded, const Color(0xff0d6a86), const Photos()), (t('Gatherings', 'Taron zumunci'), Icons.event_rounded, const Color(0xff9a6a10), const Gatherings())];
    return Leaf(tabbed: true, title: me == null ? hi : '$hi, ${me.gen < 2 ? short(me.name) : firstName(me.given)}', pull: demo ? null : () => Future.wait([s.loadFamily(), s.loadPublic()]),
      acts: [GlassButton(icon: Icons.search_rounded, symbol: 'magnifyingglass', label: t('Search', 'Nema'), onTap: () async { final p = await pickPerson(context, t('Find someone', 'Nemo mutum')); if (p != null && context.mounted) openPerson(context, p); }), Press(onTap: () => go(context, const Account()), child: Semantics(label: t('Your account', 'Asusunka'), child: me != null ? Face(me, size: 46) : Glass(radius: 23, child: SizedBox.square(dimension: 46, child: Icon(Icons.person_rounded, color: i.text)))))],
      children: [
        const _Listen(), const SizedBox(height: 16),
        if (asks + door > 0) Lines(title: t('Waiting for you', 'Yana jiranka'), children: [if (door > 0) Line(t('$door at the door', '$door a bakin ƙofa'), left: const Icon(Icons.door_front_door_outlined), onTap: () => go(context, const Members())), if (asks > 0) Line(t(asks == 1 ? 'One change to approve' : '$asks changes to approve', 'Gyare-gyare $asks don amincewa'), left: const Icon(Icons.rule_rounded), onTap: () => go(context, const Settle()))]),
        if (hello > 0) Lines(children: [Line(t(hello == 1 ? 'Someone said hello to you' : '$hello relatives said hello to you', hello == 1 ? 'Wani ya gaishe ka' : '’Yan uwa $hello sun gaishe ka'), left: const Icon(Icons.waving_hand_outlined), strong: true, onTap: () => go(context, const Meet(tab: 'hello')))]),
        GridView.count(crossAxisCount: MediaQuery.sizeOf(context).width > 560 ? 6 : 3, shrinkWrap: true, physics: const NeverScrollableScrollPhysics(), padding: EdgeInsets.zero, mainAxisSpacing: 10, crossAxisSpacing: 10, childAspectRatio: 0.98, children: [for (final (n, ic, c, page) in doors) Press(onTap: () => go(context, page), child: DecoratedBox(decoration: BoxDecoration(color: i.panel, borderRadius: BorderRadius.circular(24)), child: Padding(padding: const EdgeInsets.all(10), child: Column(mainAxisAlignment: MainAxisAlignment.center, children: [Container(width: 46, height: 46, decoration: BoxDecoration(color: Color.lerp(c, Colors.white, i.dark ? 0.12 : 0), borderRadius: BorderRadius.circular(16)), child: Icon(ic, color: Colors.white, size: 24)), const SizedBox(height: 9), Flexible(child: Text(n, textAlign: TextAlign.center, maxLines: 2, overflow: TextOverflow.ellipsis, style: th.bodySmall!.copyWith(color: i.text, fontWeight: FontWeight.w600, height: 1.15, fontSize: 13.5)))]))))]), const SizedBox(height: 16),
        if (me != null) _Mine(me) else Panel(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [Text(t('Your account is not joined to your name yet', 'Ba a haɗa asusunka da sunanka ba tukuna'), style: th.titleLarge), const SizedBox(height: 8), Text(t('The super admin joins each account to one person in the records. Once that is done, this page shows your line back to the Magaji and your cousins.', 'Babban mai kula ne ke haɗa kowane asusu da mutum ɗaya a bayanai. Da zarar an gama, wannan shafi zai nuna layinka har zuwa Magaji da ’yan uwanka.'), style: th.bodyLarge!.copyWith(color: i.text2))])),
        if (news.isNotEmpty || s.admin) Lines(title: t('News in the family', 'Labaran iyali'), act: s.admin || s.lead ? Btn(t('Add', 'Ƙara'), small: true, kind: Kind.plain, onTap: () => notice(context)) : null, children: [for (final n in news) Line('${s.ha && '${n['ha'] ?? ''}'.isNotEmpty ? n['ha'] : n['en']}', strong: true, sub: '${day(n['at'])}, ${n['who']}', onTap: () => showNotice(context, n)), if (news.isEmpty) Padding(padding: const EdgeInsets.fromLTRB(20, 0, 20, 16), child: Text(t('Nothing to announce. Births, weddings, prayers and meetings can go here.', 'Babu sanarwa. Ana iya saka haihuwa, aure, addu’a da taro a nan.'), style: th.bodySmall))]),
        if (soon != null) ...[Gathering(soon)],
        const Board(few: true), const RecentPhotos(), const _Years(),
        Panel(color: indigo, child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [Text(t('In whatever house you entered, you would eat until you were full.', 'Duk inda ka shiga za ka ci ka ƙoshi.'), style: const TextStyle(fontFamily: book, fontSize: 25, height: 1.25, color: Colors.white)), const SizedBox(height: 16), Btn(t('The town of Bugaje', 'Garin Bugaje'), kind: Kind.white, small: true, onTap: () { final k = story.indexWhere((c) => c.id == 'town'); if (k >= 0) go(context, ChapterPage(k)); })]))]);
  }
}
class _Listen extends StatelessWidget {
  const _Listen();
  @override Widget build(BuildContext context) => ListenableBuilder(listenable: player, builder: (context, _) {
    final n = (player.shown ? player.ch : store.heard?.ch ?? 0).clamp(0, story.length - 1), c = story[n], k = (player.shown ? player.para : store.heard?.para ?? 0).clamp(0, c.p.length - 1), on = player.shown && player.playing;
    return ClipRRect(borderRadius: BorderRadius.circular(30), child: Stack(children: [Positioned.fill(child: Shot(chapterPic(c), align: Alignment.center)), const Positioned.fill(child: DecoratedBox(decoration: BoxDecoration(gradient: LinearGradient(begin: Alignment.topCenter, end: Alignment.bottomCenter, colors: [Color(0x220a0e24), Color(0xe60a0e24)], stops: [0, 0.75])))),
      Padding(padding: const EdgeInsets.fromLTRB(22, 104, 22, 20), child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [Text(c.name, style: Theme.of(context).textTheme.headlineMedium!.copyWith(color: Colors.white)), const SizedBox(height: 8), Text(store.ha ? c.p[k].ha : c.p[k].en, maxLines: 3, overflow: TextOverflow.ellipsis, style: const TextStyle(fontFamily: book, fontSize: 18.5, height: 1.38, color: Color(0xfff0f1f8))), const SizedBox(height: 16), Wrap(spacing: 10, runSpacing: 10, children: [Btn(on ? t('Pause', 'Dakata') : store.heard != null ? t('Carry on listening', 'Ci gaba da sauraro') : t('Hear the story', 'Saurari tarihi'), kind: Kind.white, icon: on ? Icons.pause_rounded : Icons.play_arrow_rounded, onTap: () => player.shown ? player.toggle() : player.play(n, k)), Press(onTap: () => go(context, ChapterPage(n)), child: Glass(radius: 25, clear: true, padding: const EdgeInsets.symmetric(horizontal: 22), child: SizedBox(height: 50, child: Center(widthFactor: 1, child: Text(t('Read', 'Karanta'), style: TextStyle(fontFamily: face, color: Colors.white, fontSize: 16.5, fontWeight: FontWeight.w600))))))])]))]));
  });
}
/// The line from this person back to the Magaji.
class _Mine extends StatelessWidget {
  final Person me; const _Mine(this.me);
  @override Widget build(BuildContext context) { final i = context.ink, th = Theme.of(context).textTheme, line = store.ix.line(me.id).reversed.toList(); return Panel(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [Text(t('Your line', 'Layinka'), style: th.titleLarge), const SizedBox(height: 14), for (var k = 0; k < line.length; k++) InkWell(onTap: () => openPerson(context, line[k]), borderRadius: BorderRadius.circular(16), child: IntrinsicHeight(child: Row(children: [SizedBox(width: 50, child: Stack(alignment: Alignment.center, children: [Positioned(top: k == 0 ? 28 : 0, bottom: k == line.length - 1 ? 28 : 0, child: Container(width: 2, color: gold)), Face(line[k], size: 46)])), const SizedBox(width: 14), Expanded(child: Padding(padding: const EdgeInsets.symmetric(vertical: 10), child: Column(crossAxisAlignment: CrossAxisAlignment.start, mainAxisAlignment: MainAxisAlignment.center, children: [Text(line[k].name, style: th.bodyLarge!.copyWith(fontWeight: FontWeight.w600, height: 1.2)), Text(k == 0 ? t('You', 'Kai') : upper(relation(store.ix, me.id, line[k].id)?.bare(store.ha) ?? ''), style: th.bodySmall!.copyWith(color: i.text2))])))])))])); }
}
/// Round anniversaries that fall in this year.
class _Years extends StatelessWidget {
  const _Years();
  @override Widget build(BuildContext context) { final now = DateTime.now().year; final l = [for (final x in timeline) (x, now - (int.tryParse(RegExp(r'\d{4}').firstMatch('${x['y']}')?[0] ?? '') ?? now))].where((q) => q.$2 > 0 && (q.$2 % 10 == 0 || q.$2 % 25 == 0)).toList()..sort((a, b) => b.$2 - a.$2); if (l.isEmpty) return const SizedBox(); return Lines(title: t('To remember in $now', 'Abin tunawa a $now'), children: [for (final (x, n) in l.take(4)) Line(t('$n years ago', 'Shekara $n da suka wuce'), strong: true, sub: store.ha ? x['ha'] : x['en'])]); }
}
