/// "Do you know…?" The same reckoning as the website's src/lib/match.ts: how close two relatives are, and everything they share.
library;

import 'dart:math';
import 'family.dart';
import 'store.dart';
import 'words.dart';

typedef Why = ({String k, Object v});
class Match { final Person p; final double score; final List<Why> why; final bool kid; const Match(this.p, this.score, this.why, this.kid); }
String _low(Object? s) => '${s ?? ''}'.toLowerCase().trim();
/// A steady shuffle that changes each day, so the same faces are not always on top.
double _dice(String s) { var h = DateTime.now().millisecondsSinceEpoch ~/ 864e5; for (final c in s.codeUnits) { h = (h * 31 + c).toSigned(32); } return (h.abs() % 1000) / 1000; }

List<Match> meet(Person me, Set<String> skip) {
  final ix = store.ix, line = ix.line(me.id).map((p) => p.id).toList(), home = ix.home(me)?.place, age = ageOf(me), top = ix[line.elementAtOrNull(1)], out = <Match>[];
  final st0 = store.studies[me.id] ?? const <Rec>[], jb0 = store.jobs[me.id] ?? const <Rec>[];
  Set<String> set(Iterable<Object?> l) => l.map(_low).where((x) => x.isNotEmpty).toSet();
  final fields = set(st0.map((x) => x['field'])), subjects = set(st0.map((x) => x['field'] == null ? null : named('FIELDS', x['field']).g)), schools = set(st0.map((x) => x['school'])), titles = set(jb0.map((x) => x['title'])), trades = set(jb0.map((x) => named('WORK', x['title'] ?? '').g));
  for (final p in ix.list) {
    if (p.id == me.id || p.gen == 0 || p.died != null || skip.contains(p.id)) continue;
    final kid = !grown(p), l = ix.line(p.id); var i = 0; while (i < l.length && i < line.length && l[i].id == line[i]) { i++; }
    final up = line.length - i, dn = l.length - i; if (up <= 1 && dn <= 1) continue; // parents, children, brothers and sisters are known already
    final far = up + dn; final why = <Why>[(k: 'kin', v: far)]; var s = max(0, 7 - far) * 1.5; final pt = ix[l.elementAtOrNull(1)?.id];
    if (top?.mother != null && pt != null && pt.id != top!.id && pt.mother == top.mother) { s += 2; why.add((k: 'mother', v: top.mother!)); }
    final h = ix.home(p)?.place; String state(String x) => _low(x.split(',').last);
    if (h != null && home != null) { if (_low(h) == _low(home)) { s += 6; why.add((k: 'town', v: h)); } else if (state(h) == state(home)) { s += 3; why.add((k: 'state', v: h.split(',').last.trim())); } }
    if (_low(p.birthPlace).isNotEmpty && _low(p.birthPlace) == _low(me.birthPlace)) { s += 1.5; why.add((k: 'born', v: p.birthPlace!)); }
    final st = store.studies[p.id] ?? const <Rec>[], jb = store.jobs[p.id] ?? const <Rec>[];
    final f = st.where((x) => fields.contains(_low(x['field']))).firstOrNull; if (f != null) { s += 6; why.add((k: 'field', v: f['field'])); } else { final g = st.map((x) => x['field'] == null ? null : named('FIELDS', x['field']).g).where((g) => subjects.contains(_low(g))).firstOrNull; if (g != null) { s += 3; why.add((k: 'subject', v: g)); } }
    final sc = st.where((x) => schools.contains(_low(x['school']))).firstOrNull; if (sc != null) { s += 5; why.add((k: 'school', v: sc['school'])); }
    final j = jb.where((x) => titles.contains(_low(x['title']))).firstOrNull; if (j != null) { s += 5; why.add((k: 'job', v: j['title'])); } else { final g = jb.map((x) => named('WORK', x['title'] ?? '').g).where((g) => g != null && trades.contains(_low(g))).firstOrNull; if (g != null) { s += 2.5; why.add((k: 'trade', v: g)); } }
    final both = p.interests.where(me.interests.contains).toList(); if (both.isNotEmpty) { s += both.length * 2.2; why.add((k: 'likes', v: both)); }
    final a = ageOf(p); if (a != null && age != null) { final d = (a - age).abs(); s += max(0, 3 - d * 0.5); if (d <= 3) why.add((k: 'age', v: d)); }
    if (p.openTo.contains('mentor') && me.openTo.contains('learn')) { s += 4; why.add((k: 'help', v: 'mentor')); } if (p.openTo.contains('learn') && me.openTo.contains('mentor')) { s += 4; why.add((k: 'help', v: 'learn')); } if (p.openTo.contains('collab') && me.openTo.contains('collab')) { s += 2; why.add((k: 'help', v: 'collab')); }
    if (p.photo != null) s += 1;
    // Of someone under eighteen: a face, a name and how they are related, and nothing else.
    if (kid) { s = max(0, 7 - far) * 1.5 + (p.photo != null ? 4 : 0); why.length = 1; }
    out.add(Match(p, s + _dice(p.id) * 2.5, why, kid));
  }
  out.sort((a, b) => b.score.compareTo(a.score)); final big = out.where((m) => !m.kid).toList(), young = out.where((m) => m.kid).toList(), all = <Match>[]; var b = 0, y = 0;
  while (b < big.length || y < young.length) { all.addAll(big.skip(b).take(3)); b += 3; if (y < young.length) all.add(young[y++]); }
  return all;
}
String because(Why w, Person me, Person p) {
  String lw(String l) => word(l, '${w.v}').toLowerCase(); final v = '${w.v}', town = v.split(',').first;
  switch (w.k) {
    case 'kin': return relation(store.ix, me.id, p.id)?.say(store.ha) ?? '';
    case 'town': return t('You both live in $town', 'Dukanku kuna zaune a $town');
    case 'state': return t('You are both in $v', 'Dukanku kuna $v');
    case 'born': return t('Both born in $town', 'An haife ku duka a $town');
    case 'field': return t('You both studied ${word('FIELDS', v)}', 'Dukanku kun karanta ${word('FIELDS', v)}');
    case 'subject': return t('Both in ${lw('GROUPS')}', 'Dukanku a fannin ${lw('GROUPS')}');
    case 'school': return t('You both went to $v', 'Dukanku kun yi $v');
    case 'job': return t('Same work: ${lw('WORK')}', 'Aiki iri ɗaya: ${lw('WORK')}');
    case 'trade': return t('You both work in ${lw('GROUPS')}', 'Dukanku kuna aiki a ${lw('GROUPS')}');
    case 'mother': final n = short(store.of('wives').where((x) => x['key'] == v).firstOrNull?['name'] ?? ''); return t('Your grandparents had the same mother, $n', 'Uwar kakanninku ɗaya ce, $n');
    case 'likes': final l = (w.v as List).take(3).map((x) => word('INTERESTS', x).toLowerCase()).join(', '); return t('You both like $l', 'Dukanku kuna son $l');
    case 'age': return t('Close to your age', 'Kusan shekarunku ɗaya');
    default: return v == 'mentor' ? t('Can guide you', 'Zai iya yi maka jagora') : v == 'learn' ? t('Is looking for guidance', 'Yana neman jagora') : t('Also wants to work together', 'Shi ma yana son haɗin gwiwa');
  }
}
