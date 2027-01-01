/// One way of asking for things, used by every page that writes something down.
library;

import 'package:flutter/material.dart';
import '../core/family.dart';
import '../core/store.dart';
import '../core/words.dart';
import 'kit.dart';
import 'theme.dart';

enum Ask { text, long, year, date, one, word, many, yes, person, phone, mail, link }
class F {
  final String key, label; final Ask kind; final List<(String, String)> opts; final String? list, hint, help; final bool need; final int? max; final bool Function(Rec)? when; final List<String> say;
  const F(this.key, this.label, {this.kind = Ask.text, this.opts = const [], this.list, this.hint, this.help, this.need = false, this.max, this.when, this.say = const []});
}
/// Gives back only what was changed, with null for anything emptied, or nothing if it was closed.
Future<Rec?> form(BuildContext c, String title, List<F> fields, {Rec start = const {}, String? yes, String? text, String? remove, String? Function(Rec)? wrong}) {
  final v = {...start}, ctl = {for (final f in fields) if (const {Ask.text, Ask.long, Ask.year, Ask.phone, Ask.mail, Ask.link}.contains(f.kind)) f.key: TextEditingController(text: '${v[f.key] ?? ''}')}, turn = ValueNotifier(0);
  void set(String k, Object? x) { v[k] = x is String && x.trim().isEmpty ? null : x is String ? x.trim() : x; turn.value++; }
  String? bad() { for (final f in fields) { if (f.when != null && !f.when!(v)) continue; final x = v[f.key]; if (f.need && (x == null || (x is List && x.isEmpty))) return ''; if (x != null && f.kind == Ask.year && ((x as int) < 1700 || x > DateTime.now().year)) return t('Check the year', 'Duba shekara'); if (x != null && f.kind == Ask.link && !RegExp(r'^https://\S+\.\S+').hasMatch(x)) return t('The link must start with https://', 'Mahaɗi ya fara da https://'); } return wrong?.call(v); }
  Widget one(BuildContext c, F f) {
    final th = Theme.of(c).textTheme, i = c.ink; Widget head(Widget w) => Padding(padding: const EdgeInsets.only(bottom: 18), child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [Padding(padding: const EdgeInsets.only(left: 4, bottom: 8), child: Text(f.label, style: th.bodySmall!.copyWith(fontWeight: FontWeight.w600))), w, if (f.help != null) Padding(padding: const EdgeInsets.fromLTRB(4, 7, 4, 0), child: Text(f.help!, style: th.bodySmall))]));
    Widget box(String s, VoidCallback tap, {bool faint = false, IconData icon = Icons.unfold_more_rounded, VoidCallback? clear}) => Material(color: i.fill, borderRadius: BorderRadius.circular(16), clipBehavior: Clip.antiAlias, child: InkWell(onTap: tap, child: ConstrainedBox(constraints: const BoxConstraints(minHeight: 52), child: Padding(padding: const EdgeInsets.symmetric(horizontal: 16), child: Row(children: [Expanded(child: Text(s, style: th.bodyLarge!.copyWith(color: faint ? i.text3 : i.text))), clear != null ? IconButton(onPressed: clear, icon: const Icon(Icons.close_rounded), tooltip: t('Clear', 'Goge')) : Icon(icon, color: i.text3, size: 20)])))));
    switch (f.kind) {
      case Ask.text || Ask.long || Ask.phone || Ask.mail || Ask.link: return Field(f.label, c: ctl[f.key], hint: f.hint, lines: f.kind == Ask.long ? 3 : 1, max: f.max, type: switch (f.kind) { Ask.phone => TextInputType.phone, Ask.mail => TextInputType.emailAddress, Ask.link => TextInputType.url, _ => null }, onChanged: (x) => set(f.key, x));
      case Ask.year: return Field(f.label, c: ctl[f.key], hint: f.hint, type: TextInputType.number, max: 4, onChanged: (x) => set(f.key, int.tryParse(x)));
      case Ask.one: return head(Wrap(spacing: 8, runSpacing: 8, children: [for (final (k, s) in f.opts) Pill(s, on: '${v[f.key] ?? ''}' == k, onTap: () => set(f.key, k))]));
      case Ask.many: final l = (v[f.key] as List? ?? const []).map((e) => '$e').toList(); return head(Wrap(spacing: 8, runSpacing: 8, children: [for (final (k, s) in f.opts.isNotEmpty ? f.opts : [for (final x in words(f.list!)) (x.id, x.say)]) Pill(s, on: l.contains(k), onTap: () => set(f.key, l.contains(k) ? l.where((x) => x != k).toList() : [...l, k]))]));
      case Ask.yes: return Padding(padding: const EdgeInsets.only(bottom: 18), child: Material(color: i.fill, borderRadius: BorderRadius.circular(16), child: SwitchListTile.adaptive(value: v[f.key] == true, onChanged: (x) => set(f.key, x), title: Text(f.label, style: th.bodyLarge), subtitle: f.help == null ? null : Text(f.help!, style: th.bodySmall), activeTrackColor: i.accent)));
      case Ask.date: final x = v[f.key] as String?; return head(box(x == null ? t('Choose a day', 'Zaɓi rana') : day(x), () async { final now = DateTime.now(), d = await showDatePicker(context: c, initialDate: DateTime.tryParse(x ?? '') ?? now, firstDate: DateTime(1850), lastDate: DateTime(now.year + 5)); if (d != null) set(f.key, iso(d)); }, faint: x == null, icon: Icons.calendar_today_rounded, clear: x == null ? null : () => set(f.key, null)));
      case Ask.person: final p = store.ix[v[f.key]]; return head(box(p?.name ?? t('Choose a person', 'Zaɓi mutum'), () async { final q = await pickPerson(c, f.label); if (q != null) set(f.key, q.id); }, faint: p == null, icon: Icons.search_rounded));
      case Ask.word: final x = v[f.key] as String?; return head(box(x == null ? f.hint ?? t('Choose', 'Zaɓi') : f.list == null ? x : word(f.list!, x), () async { final r = await _pickWord(c, f); if (r != null) set(f.key, r); }, faint: x == null, icon: Icons.search_rounded, clear: x == null ? null : () => set(f.key, null)));
    }
  }
  return sheet<Rec>(c, title, (c) => ValueListenableBuilder(valueListenable: turn, builder: (c, _, __) => Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [if (text != null) Padding(padding: const EdgeInsets.only(bottom: 18), child: Text(text, style: Theme.of(c).textTheme.bodyLarge!.copyWith(color: c.ink.text2))), for (final f in fields) if (f.when == null || f.when!(v)) one(c, f)])),
    foot: (c) => ValueListenableBuilder(valueListenable: turn, builder: (c, _, __) { final w = bad(); return Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.stretch, children: [if ((w ?? '').isNotEmpty) Padding(padding: const EdgeInsets.only(bottom: 10), child: Text(w!, textAlign: TextAlign.center, style: TextStyle(color: c.ink.bad, fontWeight: FontWeight.w600))), Row(children: [if (remove != null) ...[Expanded(child: Btn(remove, kind: Kind.red, onTap: () => Navigator.pop(c, {'~remove': true}))), const SizedBox(width: 12)], Expanded(child: Btn(yes ?? t('Save', 'Adana'), kind: Kind.solid, onTap: w != null ? null : () => Navigator.pop(c, {for (final f in fields) if ('${v[f.key]}' != '${start[f.key]}' || !start.containsKey(f.key) && v[f.key] != null) f.key: v[f.key]})))])]); }));
}
/// A long list to search, where a word that is not on it may still be written.
Future<String?> _pickWord(BuildContext c, F f) {
  final q = ValueNotifier(''); final all = f.list != null ? [for (final x in words(f.list!)) (x.id, x.say)] : [for (final s in f.say) (s, s)];
  return sheet<String>(c, f.label, (c) => Column(children: [Field(t('Type to search', 'Rubuta don nema'), onChanged: (v) => q.value = v), SizedBox(height: 360, child: ValueListenableBuilder(valueListenable: q, builder: (c, v, _) { final l = all.where((x) => norm(x.$2).contains(norm(v.trim()))).toList(), fresh = v.trim().length > 1 && !l.any((x) => norm(x.$2) == norm(v.trim())); return ListView(children: [if (fresh) ListTile(contentPadding: EdgeInsets.zero, leading: const Icon(Icons.add_rounded), title: Text(t('Use “${v.trim()}”', 'Yi amfani da “${v.trim()}”')), onTap: () => Navigator.pop(c, v.trim())), for (final x in l) ListTile(contentPadding: EdgeInsets.zero, title: Text(x.$2), onTap: () => Navigator.pop(c, x.$1))]); }))]));
}
