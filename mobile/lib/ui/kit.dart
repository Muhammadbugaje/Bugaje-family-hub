/// The few pieces every page is made of.
library;

import 'dart:async';
import 'dart:math';
import 'package:cached_network_image/cached_network_image.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import '../core/family.dart';
import '../core/media.dart';
import '../core/store.dart';
import '../core/words.dart';
import 'glass.dart';
import 'theme.dart';

final navKey = GlobalKey<NavigatorState>();
Future<T?> go<T>(BuildContext c, Widget page) => Navigator.of(c).push<T>(MaterialPageRoute(builder: (_) => page));
bool still(BuildContext c) => MediaQuery.disableAnimationsOf(c);

/// A short word at the top of the screen, for what has just happened.
OverlayEntry? _toast;
void toast(String s, {bool bad = false}) {
  final o = navKey.currentState?.overlay; if (o == null) return; _toast?.remove(); late OverlayEntry e; var gone = false; void close() { if (!gone) { gone = true; e.remove(); if (_toast == e) _toast = null; } }
  e = OverlayEntry(builder: (c) => Positioned(left: 20, right: 20, bottom: MediaQuery.viewPaddingOf(c).bottom + MediaQuery.viewInsetsOf(c).bottom + 96, child: IgnorePointer(child: Center(child: TweenAnimationBuilder(tween: Tween(begin: 0.0, end: 1.0), duration: const Duration(milliseconds: 320), curve: Curves.easeOutBack, builder: (_, v, ch) => Opacity(opacity: v.clamp(0, 1), child: Transform.scale(scale: 0.9 + 0.1 * v, child: ch)), child: Semantics(liveRegion: true, child: Material(type: MaterialType.transparency, child: Container(padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 13), decoration: BoxDecoration(color: bad ? const Color(0xff8f1d17) : indigo, borderRadius: BorderRadius.circular(22), border: Border.all(color: Colors.white24, width: 0.6), boxShadow: const [BoxShadow(color: Color(0x55000000), blurRadius: 24, offset: Offset(0, 10), spreadRadius: -8)]), child: Text(s, textAlign: TextAlign.center, style: TextStyle(fontFamily: face, color: Colors.white, fontSize: 15.5, fontWeight: FontWeight.w500, height: 1.3))))))))));
  _toast = e; o.insert(e); Timer(Duration(milliseconds: bad ? 4200 : 2600), () { if (_toast == e) close(); });
}
/// Waits for the database to agree, and says so.
Future<bool> say(Future<bool> f, String good) async { final y = await f; if (y) { HapticFeedback.lightImpact(); toast(good); } else { toast(demo ? 'This is only a demonstration' : t('That was not saved. Check your connection and try again.', 'Ba a adana ba. Duba intanet ka sake gwadawa.'), bad: true); } return y; }

class Shot extends StatefulWidget {
  final String src; final bool tiny; final BoxFit fit; final Alignment align; final double? width, height; const Shot(this.src, {super.key, this.tiny = false, this.fit = BoxFit.cover, this.align = const Alignment(0, -0.35), this.width, this.height});
  @override State<Shot> createState() => _ShotState();
}
/// Tests put pictures from disk here, because they have no network.
ImageProvider Function(String src)? standIn;
class _ShotState extends State<Shot> {
  String? _u; bool _no = false;
  @override void initState() { super.initState(); _get(); }
  @override void didUpdateWidget(Shot o) { super.didUpdateWidget(o); if (o.src != widget.src || o.tiny != widget.tiny) { _u = null; _no = false; _get(); } }
  void _get() { _u = shotNow(widget.src, tiny: widget.tiny); if (_u == null) { shot(widget.src, tiny: widget.tiny).then((x) { if (mounted) setState(() { _u = x; _no = x == null; }); }); } }
  @override Widget build(BuildContext context) {
    final i = context.ink; if (standIn != null) return Image(image: standIn!(widget.src), fit: widget.fit, alignment: widget.align, width: widget.width, height: widget.height, errorBuilder: (_, __, ___) => ColoredBox(color: i.fill)); final wait = ColoredBox(color: i.fill, child: SizedBox(width: widget.width, height: widget.height, child: _no ? Icon(Icons.image_outlined, color: i.text3) : null)); if (_u == null) return wait;
    return CachedNetworkImage(imageUrl: _u!, cacheKey: '${widget.src}${widget.tiny ? '-s' : ''}', fit: widget.fit, alignment: widget.align, width: widget.width, height: widget.height, fadeInDuration: const Duration(milliseconds: 180), memCacheWidth: widget.tiny ? 300 : 1400, placeholder: (_, __) => wait, errorWidget: (_, __, ___) => ColoredBox(color: i.fill, child: SizedBox(width: widget.width, height: widget.height, child: Icon(Icons.image_outlined, color: i.text3))));
  }
}
class Face extends StatelessWidget {
  final Person? p; final String? name; final double size; const Face(this.p, {super.key, this.name, this.size = 46});
  @override Widget build(BuildContext context) {
    final n = p?.name ?? name ?? '', photo = p?.photo, c = hues[(p?.house ?? n.length) % hues.length];
    return SizedBox.square(dimension: size, child: ClipRRect(borderRadius: BorderRadius.circular(size * 0.36), child: photo != null && photo.isNotEmpty ? Shot(photo, tiny: size < 120, width: size, height: size) : DecoratedBox(decoration: BoxDecoration(gradient: LinearGradient(begin: Alignment.topLeft, end: Alignment.bottomRight, colors: [Color.lerp(c, Colors.white, 0.18)!, c])), child: Center(child: ExcludeSemantics(child: Text(initials(n), textScaler: TextScaler.noScaling, style: TextStyle(fontFamily: face, color: Colors.white, fontWeight: FontWeight.w600, fontSize: size * 0.36, letterSpacing: -0.3)))))));
  }
}

/// A plain sheet of paper on the page. Things of one kind share one panel.
class Panel extends StatelessWidget {
  final Widget child; final EdgeInsetsGeometry padding, margin; final Color? color; const Panel({super.key, required this.child, this.padding = const EdgeInsets.all(20), this.margin = const EdgeInsets.only(bottom: 16), this.color});
  @override Widget build(BuildContext context) { final i = context.ink; return Padding(padding: margin, child: Material(color: color ?? i.panel, borderRadius: BorderRadius.circular(26), clipBehavior: Clip.antiAlias, child: Padding(padding: padding, child: SizedBox(width: double.infinity, child: child)))); }
}
class Lines extends StatelessWidget {
  final List<Widget> children; final String? title; final Widget? act; final EdgeInsetsGeometry margin; const Lines({super.key, required this.children, this.title, this.act, this.margin = const EdgeInsets.only(bottom: 16)});
  @override Widget build(BuildContext context) => Panel(padding: EdgeInsets.zero, margin: margin, child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [if (title != null) Padding(padding: const EdgeInsets.fromLTRB(20, 18, 12, 8), child: Row(children: [Expanded(child: Text(title!, style: Theme.of(context).textTheme.titleLarge)), ?act])), for (var k = 0; k < children.length; k++) ...[if (k > 0) const Divider(indent: 20), children[k]], const SizedBox(height: 4)]));
}
class Line extends StatelessWidget {
  final Widget? left, right; final String title; final String? sub; final VoidCallback? onTap; final bool strong, more; const Line(this.title, {super.key, this.left, this.right, this.sub, this.onTap, this.strong = false, this.more = true});
  @override Widget build(BuildContext context) { final i = context.ink, th = Theme.of(context).textTheme; return InkWell(onTap: onTap, child: ConstrainedBox(constraints: const BoxConstraints(minHeight: 56), child: Padding(padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 10), child: Row(children: [if (left != null) ...[left!, const SizedBox(width: 14)], Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, mainAxisSize: MainAxisSize.min, children: [Text(title, style: th.bodyLarge!.copyWith(fontWeight: strong ? FontWeight.w600 : FontWeight.w500, height: 1.28)), if ((sub ?? '').isNotEmpty) Padding(padding: const EdgeInsets.only(top: 2), child: Text(sub!, style: th.bodySmall))])), if (right != null) ...[const SizedBox(width: 10), right!] else if (onTap != null && more) Icon(Icons.chevron_right_rounded, color: i.text3, size: 22)])))); }
}
Widget people(BuildContext c, Person p, {String? sub, VoidCallback? onTap, Widget? right}) => Line(p.name, left: Face(p), sub: sub ?? p.byname, onTap: onTap, right: right);

enum Kind { solid, fill, plain, red, white }
class Btn extends StatelessWidget {
  final String label; final IconData? icon; final VoidCallback? onTap; final Kind kind; final bool small, wide, busy; const Btn(this.label, {super.key, this.icon, this.onTap, this.kind = Kind.fill, this.small = false, this.wide = false, this.busy = false});
  @override Widget build(BuildContext context) {
    final i = context.ink, off = onTap == null || busy; final (bg, fg) = switch (kind) { Kind.solid => (i.accent, i.on), Kind.fill => (i.fill2, i.text), Kind.plain => (Colors.transparent, i.accent), Kind.red => (i.bad.withValues(alpha: 0.13), i.bad), Kind.white => (Colors.white, indigo) };
    return Opacity(opacity: off ? 0.45 : 1, child: Press(onTap: off ? null : () { HapticFeedback.selectionClick(); onTap!(); }, child: Container(constraints: BoxConstraints(minHeight: small ? 44 : 50), padding: EdgeInsets.symmetric(horizontal: kind == Kind.plain ? 10 : small ? 16 : 22, vertical: 8), decoration: BoxDecoration(color: bg, borderRadius: BorderRadius.circular(99)), child: Row(mainAxisSize: wide ? MainAxisSize.max : MainAxisSize.min, mainAxisAlignment: MainAxisAlignment.center, children: [if (busy) SizedBox.square(dimension: 18, child: CircularProgressIndicator(strokeWidth: 2.2, color: fg)) else if (icon != null) Icon(icon, size: small ? 19 : 21, color: fg), if (icon != null || busy) const SizedBox(width: 8), Flexible(child: Text(label, textAlign: TextAlign.center, style: TextStyle(fontFamily: face, color: fg, fontSize: small ? 15 : 16.5, fontWeight: FontWeight.w600, letterSpacing: -0.15, height: 1.2)))]))));
  }
}
class Field extends StatelessWidget {
  final String label; final TextEditingController? c; final String? hint; final int lines; final bool hide; final TextInputType? type; final ValueChanged<String>? onChanged; final Iterable<String>? fill; final int? max; final TextCapitalization caps; final ValueChanged<String>? onDone;
  const Field(this.label, {super.key, this.c, this.hint, this.lines = 1, this.hide = false, this.type, this.onChanged, this.fill, this.max, this.caps = TextCapitalization.sentences, this.onDone});
  @override Widget build(BuildContext context) => Padding(padding: const EdgeInsets.only(bottom: 16), child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [Padding(padding: const EdgeInsets.only(left: 4, bottom: 7), child: Text(label, style: Theme.of(context).textTheme.bodySmall!.copyWith(fontWeight: FontWeight.w600))), Semantics(label: label, child: TextField(controller: c, obscureText: hide, minLines: lines, maxLines: hide ? 1 : lines == 1 ? 1 : lines + 5, keyboardType: type, autofillHints: fill, onChanged: onChanged, onSubmitted: onDone, textCapitalization: type == TextInputType.emailAddress || hide ? TextCapitalization.none : caps, autocorrect: type != TextInputType.emailAddress && !hide, maxLength: max, buildCounter: (_, {required currentLength, required isFocused, maxLength}) => null, decoration: InputDecoration(hintText: hint)))]));
}
/// Choosing one of a few.
class Seg<T> extends StatelessWidget {
  final List<(T, String)> items; final T value; final ValueChanged<T> onTap; const Seg({super.key, required this.items, required this.value, required this.onTap});
  @override Widget build(BuildContext context) { final i = context.ink; return SingleChildScrollView(scrollDirection: Axis.horizontal, clipBehavior: Clip.none, child: Container(padding: const EdgeInsets.all(4), decoration: BoxDecoration(color: i.fill, borderRadius: BorderRadius.circular(99)), child: Row(children: [for (final (v, s) in items) Semantics(selected: v == value, button: true, child: GestureDetector(behavior: HitTestBehavior.opaque, onTap: () { HapticFeedback.selectionClick(); onTap(v); }, child: AnimatedContainer(duration: const Duration(milliseconds: 240), curve: Curves.easeOutCubic, constraints: const BoxConstraints(minHeight: 44), alignment: Alignment.center, padding: const EdgeInsets.symmetric(horizontal: 18), decoration: BoxDecoration(color: v == value ? (i.dark ? const Color(0x38ffffff) : Colors.white) : Colors.transparent, borderRadius: BorderRadius.circular(99), boxShadow: v == value && !i.dark ? const [BoxShadow(color: Color(0x1f0e1230), blurRadius: 10, offset: Offset(0, 3), spreadRadius: -3)] : null), child: Text(s, style: TextStyle(fontFamily: face, fontSize: 15, fontWeight: v == value ? FontWeight.w700 : FontWeight.w500, color: v == value ? i.text : i.text2)))))]))); }
}
class Pill extends StatelessWidget { final String label; final bool on; final VoidCallback? onTap; final IconData? icon; const Pill(this.label, {super.key, this.on = false, this.onTap, this.icon});
  @override Widget build(BuildContext context) { final i = context.ink; final b = AnimatedContainer(duration: const Duration(milliseconds: 180), constraints: BoxConstraints(minHeight: onTap == null ? 30 : 44), padding: EdgeInsets.symmetric(horizontal: onTap == null ? 12 : 16, vertical: 5), decoration: BoxDecoration(color: on ? i.accent : i.fill, borderRadius: BorderRadius.circular(99)), child: Row(mainAxisSize: MainAxisSize.min, children: [if (icon != null) ...[Icon(icon, size: 16, color: on ? i.on : i.text2), const SizedBox(width: 6)], Flexible(child: Text(label, style: TextStyle(fontFamily: face, fontSize: onTap == null ? 13.5 : 15, fontWeight: FontWeight.w600, color: on ? i.on : i.text2, height: 1.2)))])); return onTap == null ? b : Semantics(selected: on, child: Press(onTap: () { HapticFeedback.selectionClick(); onTap!(); }, child: b)); } }
Widget nothing(BuildContext c, String s, {Widget? act}) => Panel(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [Text(s, style: Theme.of(c).textTheme.bodyLarge!.copyWith(color: c.ink.text2)), if (act != null) ...[const SizedBox(height: 16), act]]));

/// A page: a large title that folds into the bar, with round glass buttons floating over what scrolls.
class Leaf extends StatefulWidget {
  final String title; final List<Widget> children; final List<Widget> acts; final Future<void> Function()? pull; final List<Widget> slivers; final Widget? under; final bool tabbed;
  const Leaf({super.key, required this.title, this.children = const [], this.acts = const [], this.pull, this.slivers = const [], this.under, this.tabbed = false});
  @override State<Leaf> createState() => _LeafState();
}
class _LeafState extends State<Leaf> {
  final _c = ScrollController(); final _up = ValueNotifier(false);
  @override void initState() { super.initState(); _c.addListener(() => _up.value = _c.offset > 52); }
  @override void dispose() { _c.dispose(); _up.dispose(); super.dispose(); }
  @override Widget build(BuildContext context) {
    final i = context.ink, pad = MediaQuery.viewPaddingOf(context), back = Navigator.of(context).canPop() && !widget.tabbed, side = max(18.0, (MediaQuery.sizeOf(context).width - 720) / 2);
    Widget body = CustomScrollView(controller: _c, physics: const AlwaysScrollableScrollPhysics(), slivers: [
      SliverToBoxAdapter(child: SizedBox(height: pad.top + 64)),
      SliverPadding(padding: EdgeInsets.fromLTRB(side + 2, 0, side + 2, 14), sliver: SliverToBoxAdapter(child: Semantics(header: true, child: Text(widget.title, style: Theme.of(context).textTheme.displaySmall)))),
      if (widget.under != null) SliverPadding(padding: EdgeInsets.fromLTRB(side, 0, side, 16), sliver: SliverToBoxAdapter(child: widget.under)),
      SliverPadding(padding: EdgeInsets.symmetric(horizontal: side), sliver: SliverList.list(children: widget.children)),
      for (final s in widget.slivers) SliverPadding(padding: EdgeInsets.symmetric(horizontal: side), sliver: s),
      SliverToBoxAdapter(child: SizedBox(height: pad.bottom + 168))]);
    if (widget.pull != null) body = RefreshIndicator.adaptive(onRefresh: widget.pull!, edgeOffset: pad.top + 56, child: body);
    return Scaffold(body: Stack(children: [Positioned.fill(child: body),
      // what scrolls fades away under the bar
      Positioned(top: 0, left: 0, right: 0, height: pad.top + 76, child: IgnorePointer(child: DecoratedBox(decoration: BoxDecoration(gradient: LinearGradient(begin: Alignment.topCenter, end: Alignment.bottomCenter, colors: [i.ground, i.ground.withValues(alpha: 0.86), i.ground.withValues(alpha: 0)], stops: const [0, 0.5, 1]))))),
      Positioned(top: pad.top + 6, left: 16, right: 16, child: SizedBox(height: 46, child: Row(children: [if (back) GlassButton(icon: apple ? Icons.arrow_back_ios_new_rounded : Icons.arrow_back_rounded, symbol: 'chevron.left', label: t('Back', 'Koma'), onTap: () => Navigator.maybePop(context)) else const SizedBox(width: 2), Expanded(child: Padding(padding: const EdgeInsets.symmetric(horizontal: 12), child: ValueListenableBuilder(valueListenable: _up, builder: (_, up, __) => AnimatedOpacity(opacity: up ? 1 : 0, duration: const Duration(milliseconds: 200), child: ExcludeSemantics(child: Text(widget.title, maxLines: 1, overflow: TextOverflow.ellipsis, textAlign: back ? TextAlign.center : TextAlign.left, style: Theme.of(context).textTheme.titleMedium)))))), for (final a in widget.acts) Padding(padding: const EdgeInsets.only(left: 10), child: a), if (back && widget.acts.isEmpty) const SizedBox(width: 46)])))]));
  }
}
/// Something short that comes up from below and is pushed down again.
Future<T?> sheet<T>(BuildContext c, String title, Widget Function(BuildContext) body, {Widget Function(BuildContext)? foot}) => showModalBottomSheet<T>(context: c, isScrollControlled: true, useRootNavigator: true, useSafeArea: true, backgroundColor: c.ink.solid, barrierColor: const Color(0x66080b20), showDragHandle: true, shape: const RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(34))), constraints: const BoxConstraints(maxWidth: 640), sheetAnimationStyle: still(c) ? AnimationStyle.noAnimation : null,
  builder: (c) { watch(c); final low = MediaQuery.viewInsetsOf(c).bottom; return Padding(padding: EdgeInsets.only(bottom: low), child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.stretch, children: [Padding(padding: const EdgeInsets.fromLTRB(24, 0, 24, 14), child: Semantics(header: true, child: Text(title, style: Theme.of(c).textTheme.headlineMedium))), Flexible(child: SingleChildScrollView(keyboardDismissBehavior: ScrollViewKeyboardDismissBehavior.onDrag, padding: EdgeInsets.fromLTRB(24, 0, 24, foot == null ? 24 + MediaQuery.viewPaddingOf(c).bottom : 8), child: Builder(builder: body))), if (foot != null) Padding(padding: EdgeInsets.fromLTRB(24, 10, 24, 14 + (low > 0 ? 0 : MediaQuery.viewPaddingOf(c).bottom)), child: Builder(builder: foot))])); });
Future<bool> sure(BuildContext c, String title, String text, String yes) async => await sheet<bool>(c, title, (c) => Text(text, style: Theme.of(c).textTheme.bodyLarge), foot: (c) => Row(children: [Expanded(child: Btn(t('Keep', 'Bari'), onTap: () => Navigator.pop(c, false))), const SizedBox(width: 12), Expanded(child: Btn(yes, kind: Kind.red, onTap: () => Navigator.pop(c, true)))])) ?? false;
/// Finds a person by any part of any of their names, however it is spelt.
List<Person> find(String q, {bool Function(Person)? only}) { final w = norm(q).split(RegExp(r'\s+')).where((x) => x.isNotEmpty).toList(); final l = store.ix.list.where((p) => only == null || only(p)); if (w.isEmpty) return l.toList(); final hit = <(int, Person)>[]; for (final p in l) { final n = norm('${p.name} ${p.byname ?? ''}'), first = norm(firstName(p.given)); if (w.every(n.contains)) hit.add((first.startsWith(w.first) ? 0 : 1, p)); } hit.sort((a, b) => a.$1 != b.$1 ? a.$1 - b.$1 : a.$2.gen - b.$2.gen); return hit.map((x) => x.$2).toList(); }
Future<Person?> pickPerson(BuildContext c, String title, {bool Function(Person)? only}) { final q = ValueNotifier(''); return sheet<Person>(c, title, (c) => Column(children: [Field(t('Type a name', 'Rubuta suna'), onChanged: (v) => q.value = v, caps: TextCapitalization.words), SizedBox(height: 380, child: ValueListenableBuilder(valueListenable: q, builder: (c, v, _) { final l = find(v, only: only).take(60).toList(); return ListView(children: [for (final p in l) InkWell(onTap: () => Navigator.pop(c, p), child: Padding(padding: const EdgeInsets.symmetric(vertical: 8), child: Row(children: [Face(p), const SizedBox(width: 12), Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [Text(p.name, style: Theme.of(c).textTheme.bodyLarge!.copyWith(fontWeight: FontWeight.w500)), Text(childOf(p), style: Theme.of(c).textTheme.bodySmall)]))])))]); }))])); }
String childOf(Person p) { final up = store.ix[p.parent]; return up == null ? 'Magajin Bugaje' : t('Child of ${short(up.name)}', 'Ɗan ${short(up.name)}'); }
