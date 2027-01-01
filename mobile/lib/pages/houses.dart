import 'package:flutter/material.dart';
import '../core/family.dart';
import '../core/store.dart';
import '../core/words.dart';
import '../ui/kit.dart';
import '../ui/theme.dart';
import 'shell.dart';
import 'tree.dart';

/// The houses, in the order the book gives them.
class Houses extends StatelessWidget {
  const Houses({super.key});
  @override Widget build(BuildContext context) { final s = watch(context), i = context.ink, th = Theme.of(context).textTheme, wide = MediaQuery.sizeOf(context).width; return Leaf(title: t('Houses', 'Gidaje'), under: Text(t('Each of the Magaji’s children began a house. They stand here in order of birth.', 'Kowane ɗan Magaji ya kafa gida. Ga su nan bisa jerin haihuwa.'), style: th.bodyLarge!.copyWith(color: i.text2)), slivers: [SliverGrid.builder(gridDelegate: SliverGridDelegateWithFixedCrossAxisCount(crossAxisCount: wide > 560 ? 3 : 2, mainAxisSpacing: 12, crossAxisSpacing: 12, mainAxisExtent: 252), itemCount: s.ix.houses.length, itemBuilder: (c, k) { final h = s.ix.houses[k]; return Press1(onTap: () => go(c, HousePage(h.house!)), child: DecoratedBox(decoration: BoxDecoration(color: i.panel, borderRadius: BorderRadius.circular(26)), child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [Expanded(child: ClipRRect(borderRadius: const BorderRadius.vertical(top: Radius.circular(26)), child: Stack(fit: StackFit.expand, children: [h.photo != null ? Shot(h.photo!) : ColoredBox(color: hues[h.house! % hues.length], child: Center(child: Text(initials(h.name), style: TextStyle(fontFamily: face, color: Colors.white, fontSize: 40, fontWeight: FontWeight.w600)))), Positioned(left: 10, top: 10, child: Container(constraints: const BoxConstraints(minWidth: 34), padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 5), decoration: BoxDecoration(color: const Color(0xcc12183d), borderRadius: BorderRadius.circular(12)), child: Text('${h.house}', textAlign: TextAlign.center, style: const TextStyle(color: Colors.white, fontWeight: FontWeight.w700))))]))), Padding(padding: const EdgeInsets.fromLTRB(14, 10, 14, 13), child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [Text(known(h), maxLines: 3, overflow: TextOverflow.ellipsis, style: th.titleMedium!.copyWith(fontSize: 15.5, height: 1.2)), const SizedBox(height: 3), Text(t('${s.ix.below(h.id)} people', 'Mutane ${s.ix.below(h.id)}'), style: th.bodySmall)]))]))); })]); }
}
class Press1 extends StatelessWidget { final Widget child; final VoidCallback onTap; const Press1({super.key, required this.child, required this.onTap}); @override Widget build(BuildContext context) => Semantics(button: true, child: GestureDetector(onTap: onTap, child: child)); }
class HousePage extends StatelessWidget {
  final int n; const HousePage(this.n, {super.key});
  @override Widget build(BuildContext context) {
    final s = watch(context), h = s.ix.houses.where((x) => x.house == n).firstOrNull, th = Theme.of(context).textTheme; if (h == null) return const SizedBox(); final kids = s.ix.kidsOf(h.id);
    return Leaf(title: t('House $n', 'Gida na $n'), children: [Panel(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [InkWell(onTap: () => openPerson(context, h), child: Row(children: [Face(h, size: 84), const SizedBox(width: 16), Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [Text(h.name, style: th.titleLarge), if (h.byname != null) Text(h.byname!, style: th.bodySmall)]))])), const SizedBox(height: 16), Row(children: [for (final (v, l) in [(kids.length, t('children', '’ya’ya')), (kids.fold(0, (a, k) => a + s.ix.kidsOf(k.id).length), t('grandchildren', 'jikoki')), (s.ix.below(h.id), t('in all', 'gaba ɗaya'))]) Expanded(child: Column(children: [Text('$v', style: th.headlineMedium), Text(l, style: th.bodySmall)]))]), const SizedBox(height: 16), Btn(t('See this house as a tree', 'Duba gidan a bishiya'), icon: Icons.account_tree_outlined, wide: true, onTap: () => go(context, TreePage(at: h.id)))])),
      for (final k in kids) Lines(children: [people(context, k, onTap: () => openPerson(context, k)), for (final g in s.ix.kidsOf(k.id)) Padding(padding: const EdgeInsets.only(left: 26), child: Line(g.name, left: Face(g, size: 36), onTap: () => openPerson(context, g)))])]);
  }
}
