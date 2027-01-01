import 'package:flutter/material.dart';
import '../core/family.dart';
import '../core/store.dart';
import '../core/words.dart';
import '../ui/glass.dart';
import '../ui/kit.dart';
import '../ui/theme.dart';
import 'people.dart';
import 'shell.dart';
import 'web.dart';

/// One person, the parent above and the children below. Touching anyone moves the tree to them, so it always fits a phone.
class TreePage extends StatefulWidget { final String? at; const TreePage({super.key, this.at}); @override State<TreePage> createState() => _TreePageState(); }
class _TreePageState extends State<TreePage> {
  late String _at = widget.at ?? 'm'; bool _down = true;
  void _to(String id) { final a = store.ix[id], b = store.ix[_at]; setState(() { _down = (a?.gen ?? 0) >= (b?.gen ?? 0); _at = id; }); }
  @override Widget build(BuildContext context) {
    final s = watch(context), p = s.ix[_at] ?? s.ix['m']; if (p == null) return const SizedBox(); final up = s.ix[p.parent], kids = s.ix.kidsOf(p.id), sib = up == null ? const <Person>[] : s.ix.kidsOf(up.id), i = context.ink, th = Theme.of(context).textTheme, k = sib.indexOf(p);
    return Leaf(title: t('The tree', 'Bishiya'), acts: [GlassButton(icon: Icons.view_in_ar_rounded, symbol: 'view.3d', label: t('See it in 3D', 'Duba a 3D'), onTap: () => go(context, Web('/home/tree?at=${p.id}', title: t('The tree in 3D', 'Bishiya a 3D')))), if (s.me != null && s.me != p.id) GlassButton(icon: Icons.my_location_rounded, symbol: 'scope', label: t('Go to me', 'Je wurina'), onTap: () => _to(s.me!))], children: [
      AnimatedSwitcher(duration: Duration(milliseconds: still(context) ? 0 : 380), switchInCurve: Curves.easeOutCubic, transitionBuilder: (c, a) => FadeTransition(opacity: a, child: SlideTransition(position: Tween(begin: Offset(0, _down ? 0.06 : -0.06), end: Offset.zero).animate(a), child: c)), layoutBuilder: (c, _) => c ?? const SizedBox(), child: Column(key: ValueKey(p.id), children: [
        if (up != null) ...[Press(onTap: () => _to(up.id), child: _Small(up)), Container(width: 2, height: 24, color: gold)],
        Row(children: [if (sib.length > 1) IconButton(onPressed: k > 0 ? () => _to(sib[k - 1].id) : null, tooltip: t('The one before', 'Na gabansa'), icon: const Icon(Icons.chevron_left_rounded, size: 30)) else const SizedBox(width: 24), Expanded(child: GestureDetector(onHorizontalDragEnd: (d) { final v = d.primaryVelocity ?? 0; if (v < -200 && k < sib.length - 1) _to(sib[k + 1].id); if (v > 200 && k > 0) _to(sib[k - 1].id); }, child: Press(to: 0.97, onTap: () => openPerson(context, p), child: Container(padding: const EdgeInsets.all(18), decoration: BoxDecoration(color: p.gen == 0 ? indigo : i.panel, borderRadius: BorderRadius.circular(30), border: Border.all(color: gold, width: 2)), child: Column(children: [if (p.gen > 0) Face(p, size: 96) else const Icon(Icons.park_rounded, size: 60, color: Color(0xffefc46a)), const SizedBox(height: 12), Text(known(p), textAlign: TextAlign.center, style: th.titleLarge!.copyWith(color: p.gen == 0 ? Colors.white : null)), const SizedBox(height: 4), Text(genOf(p), textAlign: TextAlign.center, style: th.bodySmall!.copyWith(color: p.gen == 0 ? Colors.white70 : null))]))))), if (sib.length > 1) IconButton(onPressed: k < sib.length - 1 ? () => _to(sib[k + 1].id) : null, tooltip: t('The one after', 'Na bayansa'), icon: const Icon(Icons.chevron_right_rounded, size: 30)) else const SizedBox(width: 24)]),
        if (kids.isNotEmpty) ...[Container(width: 2, height: 24, color: gold), Padding(padding: const EdgeInsets.only(bottom: 14), child: Text(t('${kids.length} ${kids.length == 1 ? 'child' : 'children'}', '’Ya’ya ${kids.length}'), style: th.titleMedium)), LayoutBuilder(builder: (c, b) { final n = b.maxWidth > 560 ? 4 : 2, w = (b.maxWidth - 10 * (n - 1)) / n; return Wrap(spacing: 10, runSpacing: 10, children: [for (final q in kids) SizedBox(width: w, child: Press(onTap: () => _to(q.id), child: _Small(q, count: s.ix.kidsOf(q.id).length)))]); })] else Padding(padding: const EdgeInsets.only(top: 20), child: Text(t('No children in the records', 'Babu ’ya’ya a bayanai'), style: th.bodySmall))]))]);
  }
}
class _Small extends StatelessWidget { final Person p; final int count; const _Small(this.p, {this.count = 0}); @override Widget build(BuildContext context) { final i = context.ink, th = Theme.of(context).textTheme; return Container(constraints: const BoxConstraints(minHeight: 64), padding: const EdgeInsets.all(10), decoration: BoxDecoration(color: i.panel, borderRadius: BorderRadius.circular(22)), child: Row(mainAxisSize: MainAxisSize.min, children: [if (p.gen > 0) Face(p, size: 44) else const Icon(Icons.park_rounded, size: 36, color: gold), const SizedBox(width: 10), Flexible(child: Column(crossAxisAlignment: CrossAxisAlignment.start, mainAxisSize: MainAxisSize.min, children: [Text(short(p.name), maxLines: 2, overflow: TextOverflow.ellipsis, style: th.bodyLarge!.copyWith(fontSize: 14.5, fontWeight: FontWeight.w600, height: 1.18)), if (count > 0) Text(t('$count below', '$count ƙasa'), style: th.bodySmall!.copyWith(fontSize: 12.5))]))])); } }
