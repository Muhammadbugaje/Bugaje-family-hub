import 'package:flutter/material.dart';
import '../core/family.dart';
import '../core/store.dart';
import '../core/words.dart';
import '../ui/kit.dart';
import '../ui/theme.dart';
import 'shell.dart';

/// Any two people, how they are related, and the way from one to the other.
class Related extends StatefulWidget { final String? b; const Related({super.key, this.b}); @override State<Related> createState() => _RelatedState(); }
class _RelatedState extends State<Related> {
  late String? _a = store.me, _b = widget.b;
  @override Widget build(BuildContext context) {
    final s = watch(context), i = context.ink, th = Theme.of(context).textTheme, a = s.ix[_a], b = s.ix[_b]; final tie = a != null && b != null ? relation(s.ix, a.id, b.id, a.id == s.me ? null : Whose.of(a)) : null, back = a != null && b != null && a != b ? relation(s.ix, b.id, a.id, a.id == s.me ? Whose.their(b) : Whose.of(b)) : null;
    Widget who(Person? p, String ask, void Function(String) set) => Press1(ask, p, () async { final q = await pickPerson(context, ask); if (q != null) setState(() => set(q.id)); });
    Widget side(List<Person> l, Person to) => Column(children: [for (final p in l.reversed) ...[Press2(p, on: p == to), if (p != l.first) Container(width: 2, height: 14, color: gold)]]);
    return Leaf(title: t('How we are related', 'Dangantakarmu'), children: [Panel(child: Column(children: [who(a, t('First person', 'Mutum na farko'), (v) => _a = v), Padding(padding: const EdgeInsets.symmetric(vertical: 4), child: IconButton(onPressed: () => setState(() { final x = _a; _a = _b; _b = x; }), tooltip: t('Change places', 'Musanya wuri'), icon: const Icon(Icons.swap_vert_rounded))), who(b, t('Second person', 'Mutum na biyu'), (v) => _b = v)])),
      if (tie != null && a != b) ...[Panel(color: indigo, child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [Text(t('${short(b!.name)} is', '${short(b.name)}'), style: th.bodyLarge!.copyWith(color: Colors.white70)), const SizedBox(height: 4), Text('${upper(tie.say(s.ha))}.', style: th.headlineMedium!.copyWith(color: Colors.white, height: 1.25)), if (back != null) Padding(padding: const EdgeInsets.only(top: 14), child: Text(a!.id == s.me ? t('To ${short(b.name)}, you are ${back.say(false)}.', 'A wurin ${short(b.name)}, kai ${back.say(true)} ne.') : t('And ${short(a.name)} is ${back.say(false)}.', '${short(a.name)} kuma ${back.say(true)}.'), style: th.bodyLarge!.copyWith(color: const Color(0xffdfe2ef))))])),
        if (tie.common != null) Panel(child: Column(children: [Press2(tie.common!, big: true), const SizedBox(height: 6), Text(t('Where the two lines meet', 'Inda layukan biyu suka haɗu'), style: th.bodySmall), const SizedBox(height: 12), Row(crossAxisAlignment: CrossAxisAlignment.start, children: [for (final (l, to) in [(tie.la, a!), (tie.lb, b)]) Expanded(child: Padding(padding: const EdgeInsets.symmetric(horizontal: 4), child: side(l.skip(l.indexOf(tie.common!) + 1).toList(), to)))])]))]
      else if (a != null && a == b) nothing(context, t('That is the same person.', 'Mutum ɗaya ne.')) else Padding(padding: const EdgeInsets.all(8), child: Text(t('Choose two people to see how they are related.', 'Zaɓi mutum biyu don ganin dangantakarsu.'), style: th.bodyLarge!.copyWith(color: i.text2)))]);
  }
}
class Press1 extends StatelessWidget { final String ask; final Person? p; final VoidCallback onTap; const Press1(this.ask, this.p, this.onTap, {super.key}); @override Widget build(BuildContext context) { final i = context.ink; return Material(color: i.fill, borderRadius: BorderRadius.circular(20), clipBehavior: Clip.antiAlias, child: Line(p?.name ?? ask, left: p == null ? CircleAvatar(radius: 23, backgroundColor: i.fill2, child: Icon(Icons.search_rounded, color: i.text2)) : Face(p), sub: p == null ? null : childOf(p!), onTap: onTap)); } }
class Press2 extends StatelessWidget { final Person p; final bool on, big; const Press2(this.p, {super.key, this.on = false, this.big = false}); @override Widget build(BuildContext context) { final i = context.ink; return Semantics(button: true, child: GestureDetector(onTap: () => openPerson(context, p), child: Container(padding: const EdgeInsets.all(10), decoration: BoxDecoration(color: on ? i.soft : i.fill, borderRadius: BorderRadius.circular(20), border: on ? Border.all(color: i.accent, width: 1.5) : null), child: Column(children: [if (p.gen > 0) Face(p, size: big ? 60 : 44) else const Icon(Icons.park_rounded, color: gold, size: 40), const SizedBox(height: 6), Text(short(p.name), textAlign: TextAlign.center, style: Theme.of(context).textTheme.bodySmall!.copyWith(color: i.text, fontWeight: FontWeight.w600, height: 1.2))])))); } }
