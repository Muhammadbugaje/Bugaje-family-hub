/// The lessons. They are built from what the family's records hold at this moment, by the same rules and with the same names as the
/// website's src/lib/course.ts, so a lesson finished here is finished there as well.
library;

import 'dart:math';
import 'family.dart';
import 'store.dart';
import 'words.dart';

final _r = Random();
List<T> mix<T>(Iterable<T> a) => a.toList()..shuffle(_r);
class Ex {
  final String kind, ask; // pick truth type order match multi sort
  final List<({String t, String? pic})> opts; final Object? ok; final List<String> items; final List<(String, String)> pairs; final List<String> bins; final List<(String, int)> sort;
  String? why, pic, about; final ({String top, List<String?> row})? tree;
  Ex(this.kind, this.ask, {this.opts = const [], this.ok, this.items = const [], this.pairs = const [], this.bins = const [], this.sort = const [], this.why, this.pic, this.about, this.tree});
  String get answer => switch (kind) { 'pick' => opts[ok as int].t, 'truth' => ok == true ? t('True', 'Gaskiya') : t('Not true', 'Ba gaskiya ba'), 'type' => (ok as List).first, 'order' => items.join(', '), 'multi' => (ok as List).join(', '), 'sort' => [for (var k = 0; k < 2; k++) '${bins[k]}: ${sort.where((x) => x.$2 == k).map((x) => x.$1).join(', ')}'].join('. '), _ => pairs.map((p) => '${p.$1}: ${p.$2}').join(', ') };
}
class Node { final String id, name; final List<Ex> Function() make; final String? read; final List<String> who; const Node(this.id, this.name, this.make, {this.read, this.who = const []}); }
class Unit { final String id, name, about, stage; final List<Node> nodes; int hue = 0; Unit(this.id, this.name, this.about, this.stage, this.nodes); }
const stages = [
  (id: 'roots', en: 'Roots', ha: 'Tushe', aen: 'The scholars before us, and the road to Katsina', aha: 'Malaman da suka gabace mu, da hanyar zuwa Katsina'),
  (id: 'first', en: 'The Magaji and his forty', ha: 'Magaji da ’ya’yansa arba’in', aen: 'His life, his wives and his children', aha: 'Rayuwarsa, matansa da ’ya’yansa'),
  (id: 'houses', en: 'The houses and the town', ha: 'Gidaje da gari', aen: 'How the houses grew, the offices and the years', aha: 'Yadda gidaje suka girma, sarauta da shekaru'),
  (id: 'grand', en: 'Grandchildren, house by house', ha: 'Jikoki, gida-gida', aen: 'Every house, a few people at a time', aha: 'Kowane gida, mutane kaɗan a lokaci guda'),
  (id: 'great', en: 'Great-grandchildren', ha: '’Ya’yan jikoki', aen: 'The young ones, and whose they are', aha: 'Yara, da iyayensu'),
  (id: 'keeper', en: 'Keeper of the family', ha: 'Mai adana iyali', aen: 'How any two people are related', aha: 'Dangantakar kowane mutum biyu')];

Ex? _pick(String ask, String right, Iterable<String> wrong, {String? why, String? pic, Map<String, String?> pics = const {}, ({String top, List<String?> row})? tree}) { final w = mix(wrong.where((x) => x.isNotEmpty && x != right).toSet()).take(3).toList(); if (w.isEmpty) return null; final o = mix([right, ...w]); return Ex('pick', ask, opts: [for (final x in o) (t: x, pic: pics[x])], ok: o.indexOf(right), why: why, pic: pic, tree: tree); }
List<Ex> _some(Iterable<Ex?> a, int n) => mix(a.whereType<Ex>()).take(n).toList();
List<String> _uniq(Iterable<String> a) => a.toSet().toList();

/// A question the admin wrote. Anything incomplete is left out instead of breaking a lesson.
Ex? own(Rec l) {
  final ha = store.ha; String say(dynamic o) => ha && '${o['ha'] ?? ''}'.isNotEmpty ? o['ha'] : o['en'] ?? ''; final ask = ha && '${l['ha'] ?? ''}'.isNotEmpty ? l['ha'] as String : '${l['en']}'; final w = '${(ha ? l['why_ha'] : null) ?? ''}'.isNotEmpty ? '${l['why_ha']}' : '${l['why_en'] ?? ''}', why = w.isEmpty ? null : w, pic = l['pic'] as String?, a = l['answer']; final o = (l['options'] as List?) ?? const [];
  switch (l['kind']) {
    case 'truth': return Ex('truth', ask, ok: a == true, why: why, pic: pic);
    case 'type': final ok = a is List ? a.map((x) => '$x').where((x) => x.isNotEmpty).toList() : <String>[]; return ok.isEmpty ? null : Ex('type', ask, ok: ok, why: why, pic: pic);
    case 'order': return o.length > 1 ? Ex('order', ask, items: o.map(say).toList(), why: why, pic: pic) : null;
    default: final i = a is int ? a : 0; return o.length > 1 && i < o.length ? _pick(ask, say(o[i]), [for (var k = 0; k < o.length; k++) if (k != i) say(o[k])], why: why, pic: pic) : null;
  }
}
final _link = 'The In On At He His Her She It They A An And But When After Before From To By For As This That There Then If So Of With Yet Not One Two Da Ya Ta Sun Shi Ita Su Na Ba Amma Sai Kuma Wannan Lokacin Bayan Kafin Daga Ga Ko Don Duk Akwai Wani Wata I We'.split(' ').toSet();
final _name = RegExp(r'(?<=[\p{Ll},’] )(\p{Lu}[\p{L}’]+(?: \p{Lu}[\p{L}’]+){0,2})', unicode: true), _year = RegExp(r'\b(1[4-9]\d\d|20[0-3]\d)\b');
List<Ex> _chapter(Chapter c, List<Chapter> all) {
  String l(({String en, String ha}) p) => store.ha ? p.ha : p.en; Iterable<String> names(String s) => _name.allMatches(s).map((m) => m[0]!).where((x) => !_link.contains(x.split(' ').first));
  final why = t('From the chapter “${c.en}”.', 'Daga babin “${c.ha}”.'), pool = _uniq(all.expand((x) => x.p.expand((p) => names(l(p))))), out = <Ex>[];
  for (final s in c.p.expand((p) => l(p).split(RegExp(r'(?<=[.!?])\s+')))) {
    if (s.length < 30 || s.length > 260) continue;
    final y = _year.firstMatch(s)?[0];
    if (y != null) { final n = int.parse(y), near = [-12, -7, -3, 4, 9, 15, 21].map((d) => n + d).where((x) => x <= DateTime.now().year).map((x) => '$x').toList(); final e = _pick(s.replaceFirst(y, '_____'), y, near, why: why); if (e != null) out.add(e); if (_r.nextDouble() < 0.4) { final ok = _r.nextBool(); out.add(Ex('truth', ok ? s : s.replaceFirst(y, mix(near).first), ok: ok, why: ok ? why : t('It was $y. $why', 'Shekarar $y ce. $why'))); } }
    final k = mix(names(s).where((x) => x.length > 3)).firstOrNull; if (k != null) { final e = _pick(s.replaceFirst(k, '_____'), k, pool.where((x) => x.split(' ').length == k.split(' ').length && !s.contains(x)), why: why); if (e != null) out.add(e); }
  }
  return out;
}

List<Unit> course() {
  final ix = store.ix, me = store.self, lessons = store.of('lessons'), off = lessons.where((l) => l['unit'] == '~off').map((l) => l['en']).toSet(), units = <Unit>[]; final H = ix.houses; String gap(Person p) => gapped(p, ix[p.parent]);
  List<Ex?> mine(String u) => lessons.where((l) => l['live'] == true && l['unit'] == u).map(own).toList();
  List<Ex> Function() withOwn(String id, Iterable<Ex?> Function() f) => () { final m = _some(mine(id), 3); return mix([...m, ..._some(f(), 9 - m.length)]); };
  const at = {'forty': 'first', 'mothers': 'first', 'houses': 'houses', 'years': 'houses', 'kin': 'keeper', 'before': 'roots', 'ara': 'roots', 'magaji': 'first', 'town': 'houses'};
  void family(String id, String name, String about, List<Node> nodes) { if (!off.contains(id) && nodes.isNotEmpty) units.add(Unit(id, name, about, at[id] ?? 'keeper', nodes)); }
  final faces = {for (final h in H) known(h): h.photo}; final hid = t('The parent’s name is left out, because it is the answer.', 'An ɓoye sunan mahaifi, domin shi ne amsar.');
  List<Ex?> named1(Person p, {bool kin = false}) => [if (p.photo != null) Ex('type', t('Write the name of this person', 'Rubuta sunan wannan'), pic: p.photo, ok: [short(p.name), firstName(p.given), '${firstName(p.given)} Bugaje', if (p.byname != null) p.byname!], why: known(p), about: p.id)];

  // ---- the forty
  List<Ex> Function() forty(int from, int to) => withOwn('forty', () {
    final g = H.sublist(from, to), out = <Ex?>[];
    for (final p in g) {
      final n = known(p), was = out.length; out.add(_pick(t('Whose house is number ${p.house}?', 'Gidan wa ne mai lamba ${p.house}?'), n, g.map(known), why: t('$n is number ${p.house} of the forty.', '$n ne na ${p.house} cikin arba’in.'), pics: faces));
      if (p.photo != null) out..add(_pick(t('Who is this?', 'Wane ne wannan?'), n, H.map(known), pic: p.photo))..addAll(named1(p));
      if (p.byname != null) out.add(_pick(t('Who is known as ${p.byname}?', 'Wa ake kira ${p.byname}?'), short(p.name), H.where((x) => x.byname != p.byname).map((x) => short(x.name)), why: '$n.', pics: {for (final x in H) short(x.name): x.photo}));
      for (var j = was; j < out.length; j++) { out[j]?.about = p.id; }
    }
    for (var i = 0; i < 2; i++) { final q = mix(g).take(4).toList()..sort((a, b) => a.house! - b.house!); if (q.length > 2) out.add(Ex('order', t('Put them in order, oldest first', 'Jera su, babba na farko'), items: q.map(known).toList(), why: q.map((x) => '${x.house}. ${known(x)}').join(', '))); }
    final ab = mix(g); if (ab.length > 1) { final a = ab[0], b = ab[1]; out.add(Ex('truth', t('${known(a)} was born before ${known(b)}.', 'An haifi ${known(a)} kafin ${known(b)}.'), ok: a.house! < b.house!, why: t('House ${a.house} and house ${b.house}.', 'Gida na ${a.house} da gida na ${b.house}.'))); }
    final by = mix(g.where((x) => x.byname != null)).take(4).toList(); if (by.length > 2 && by.map((x) => x.byname).toSet().length == by.length) out.add(Ex('match', t('Match each name to the nickname', 'Haɗa kowane suna da laƙabinsa'), pairs: [for (final x in by) (short(x.name), x.byname!)]));
    return out;
  });
  Iterable<(int, int)> steps(int n) sync* { for (var i = 0; i < H.length; i += n) { yield (i, min(H.length, i + n)); } }
  family('forty', t('The forty', 'Arba’in ɗin'), t('His children, by name, face and order', '’Ya’yansa: suna, fuska da jeri'), [for (final (a, b) in steps(5)) Node('five-$a', t('Meet ${a + 1} to $b', 'Haɗu da ${a + 1} zuwa $b'), forty(a, b), who: H.sublist(a, b).map((p) => p.id).toList()), for (final (a, b) in steps(10)) Node('forty-$a', t('${a + 1} to $b', '${a + 1} zuwa $b'), forty(a, b)), if (H.length > 10) Node('forty-all', t('All of them', 'Dukansu'), forty(0, H.length))]);

  // ---- the mothers
  final W = [for (final w in store.of('wives')) (w: w, kids: H.where((h) => h.mother == w['key']).toList())].where((x) => x.kids.isNotEmpty).toList();
  List<Ex> Function() mothers(List<({Rec w, List<Person> kids})> L) => withOwn('mothers', () { final out = <Ex?>[], pics = {for (final x in W) '${x.w['name']}': x.w['photo'] as String?};
    for (final x in L) { final wn = '${x.w['name']}'; for (final k in mix(x.kids).take(3)) { out.add(_pick(t('Who is the mother of ${known(k)}?', 'Wace ce mahaifiyar ${known(k)}?'), wn, pics.keys, pic: k.photo, pics: pics)); } out.add(_pick(t('Which of these is a child of $wn?', 'Wane ne ɗan $wn a cikin waɗannan?'), known(mix(x.kids).first), H.where((h) => h.mother != null && h.mother != x.w['key']).map(known), pics: faces)); }
    final m = mix(L).take(4).toList(); if (m.length > 2) out.add(Ex('match', t('Match each child to the mother', 'Haɗa kowane ɗa da mahaifiyarsa'), pairs: [for (final x in m) (known(mix(x.kids).first), '${x.w['name']}')])); return out; });
  if (W.length > 3) { final half = (W.length / 2).ceil(); family('mothers', t('The mothers', 'Iyaye mata'), t('Whose mother is whose', 'Wace ce mahaifiyar wa'), [Node('mothers-1', t('The first wives', 'Matan farko'), mothers(W.sublist(0, half))), Node('mothers-2', t('The later wives', 'Matan baya'), mothers(W.sublist(half))), Node('mothers-all', t('All of them', 'Dukansu'), mothers(W))]); }

  // ---- house by house
  final big = H.where((h) => ix.kidsOf(h.id).isNotEmpty).toList();
  List<Ex> Function() inside(List<Person> L) => withOwn('houses', () { final out = <Ex?>[];
    for (final h in L) {
      final k = ix.kidsOf(h.id), c = mix(k).first; out..add(_pick(t('${gap(c)} is a child of one of these. Which one?', '${gap(c)} ɗan ɗaya ne daga waɗannan. Wane ne?'), known(h), big.where((x) => !ix.kidsOf(x.id).any((z) => firstName(z.name) == firstName(c.name))).map(known), why: '${known(c)}.', pics: faces))..add(_pick(t('How many children of ${known(h)} are in the records?', '’Ya’yan ${known(h)} nawa ne a bayanai?'), '${k.length}', [-3, -2, -1, 1, 2, 3].map((d) => k.length + d).where((x) => x > 0).map((x) => '$x'), pic: h.photo));
      final names = _uniq(k.map(gap)), others = _uniq(big.where((x) => x != h).expand((x) => ix.kidsOf(x.id).map(gap))).where((x) => !names.contains(x)).toList(); if (names.length > 2 && others.isNotEmpty) out.add(_pick(t('Who is not a child of ${known(h)}?', 'Wane ne ba ɗan ${known(h)} ba?'), mix(others).first, names, why: hid));
      final g = k.where((x) => ix.kidsOf(x.id).isNotEmpty).firstOrNull; if (g != null) out.add(_pick(t('${known(g)} has a child here. Who is it?', '${known(g)} yana da ɗa a nan. Wane ne?'), gap(mix(ix.kidsOf(g.id)).first), others, why: hid));
    } return out; });
  final own1 = big.where((h) => h.house == me?.house).toList();
  family('houses', t('House by house', 'Gida-gida'), t('The grandchildren, and whose they are', 'Jikoki, da iyayensu'), [if (own1.isNotEmpty) Node('houses-own', t('Your own house', 'Gidanku'), inside(own1)), for (var i = 0; i * 8 < big.length; i++) () { final L = big.sublist(i * 8, min(big.length, i * 8 + 8)); return Node('houses-$i', t('Houses ${L.first.house} to ${L.last.house}', 'Gida ${L.first.house} zuwa ${L.last.house}'), inside(L)); }()]);

  // ---- who is who to whom
  List<Ex> Function() kin(bool near) => withOwn('kin', () {
    final out = <Ex?>[], all = ix.list.where((p) => p.gen > 0).toList(), A = near ? me : null, seen = <(Person, Person, String)>[];
    String? rel(Person a, Person b) { final r = relation(ix, a.id, b.id, A != null ? Whose.you(A.sex) : Whose.their(a)); return r == null ? null : upper(r.bare(store.ha)); }
    for (final b in mix(A != null ? all.where((p) => p.house == A.house && p.id != A.id) : all).take(40)) { final a = A ?? mix(all.where((p) => p.house != b.house || p.gen != b.gen)).firstOrNull; if (a == null || a.id == b.id) continue; final r = rel(a, b); if (r != null) seen.add((a, b, r)); if (seen.length >= 14) break; }
    for (final (a, b, r) in seen) { final kinds = mix(all.where((x) => x.id != a.id && x.sex == b.sex)).take(40).map((x) => rel(a, x)).whereType<String>(); final chain = [ix[b.parent], ix[ix[b.parent]?.parent]].whereType<Person>().where((x) => x.gen > 0).map((x) => short(x.name)).join(', '); out.add(_pick(A != null ? t('What is ${known(b)} to you?', 'Mene ne dangantakar ${known(b)} da kai?') : t('What is ${known(b)} to ${known(a)}?', 'Mene ne dangantakar ${known(b)} da ${known(a)}?'), r, kinds, pic: b.photo, why: chain.isEmpty ? null : t('${known(b)} comes from $chain.', '${known(b)} ya fito daga $chain.'))); } return out; });
  family('kin', t('Who is who to whom', 'Dangantaka'), t('Uncles, cousins and the rest', 'Kawu, ’yan uwa da sauransu'), [if (me != null && me.gen > 0) Node('kin-me', t('You and yours', 'Kai da naka'), kin(true)), Node('kin-1', t('Any two people', 'Kowane mutum biyu'), kin(false)), Node('kin-2', t('Harder', 'Mai wuya'), kin(false))]);

  // ---- the story
  for (final p in parts) { final cs = story.where((c) => c.part == p['id']).toList(); family(p['id'], t(p['en'], p['ha']), t('From the story', 'Daga tarihi'), [for (final c in cs) Node('c-${c.id}', c.name, withOwn(p['id'], () { final a = _chapter(c, story); return [...a, if (a.length < 6) ...cs.where((x) => x != c).expand((x) => mix(_chapter(x, story)).take(2))]; }), read: c.id)]); }

  // ---- years and offices
  List<Ex> Function() when() => withOwn('years', () {
    final out = <Ex?>[], now = DateTime.now().year, L = timeline.where((x) => RegExp(r'^\d{4}').hasMatch('${x['y']}')).toList(); int y(Rec x) => int.parse('${x['y']}'.substring(0, 4)); String say(Rec x) => store.ha ? x['ha'] : x['en'];
    for (final x in L) { out.add(_pick(say(x), '${x['y']}', [...mix(L.map((z) => '${z['y']}')).take(2), ...[-11, -6, 5, 13].map((d) => y(x) + d).where((z) => z <= now).map((z) => '$z')], pic: x['pic'])); }
    for (var i = 0; i < 2; i++) { final q = mix(L).take(3).toList()..sort((a, b) => y(a) - y(b)); if (q.length == 3 && q.map(y).toSet().length == 3) out.add(Ex('order', t('Which came first? Put them in order', 'Wanne ya fara? Jera su'), items: q.map(say).toList(), why: q.map((x) => x['y']).join(', '))); }
    final M = magajis; for (final m in M) { final f = min(now, (m['from'] as int) + 1); out.add(_pick(t('Who was Magajin Bugaje in $f?', 'Wa ke Magajin Bugaje a shekarar $f?'), m['name'], M.map((x) => '${x['name']}'), why: '${m['name']}, ${m['from']}–${(m['to'] ?? 0) == 0 ? t('today', 'yau') : m['to']}.')); }
    final q = mix(M).take(4).toList()..sort((a, b) => (a['from'] as int) - (b['from'] as int)); if (q.length > 2) out.add(Ex('order', t('Put the Magajis in order', 'Jera Magaddan'), items: q.map((x) => '${x['name']}').toList(), why: q.map((x) => '${x['name']} ${x['from']}').join(', '))); return out; });
  family('years', t('Years and offices', 'Shekaru da sarauta'), t('What happened when', 'Abin da ya faru, da lokacinsa'), [Node('years-1', t('When was it?', 'Yaushe ne?'), when()), Node('years-2', t('Once more, from memory', 'Sake, da ka'), when())]);

  // ---- a few people in each lesson, then the whole house
  List<Ex> Function() crowd(List<Person> L, List<Person> parents, List<Person> near) => () {
    final out = <Ex?>[], names = L.map(gap).toSet(), strangers = _uniq(near.map(gap)).where((x) => !names.contains(x)).toList(); bool same(Person a, Person b) => firstName(a.given) == firstName(b.given);
    for (final p in L) {
      final up = ix[p.parent]; if (up == null) continue; final sib = ix.kidsOf(up.id), others = parents.where((x) => x.id != up.id && !ix.kidsOf(x.id).any((k) => same(k, p))).toList(); void add(Ex? e, [String? why]) { if (e != null) out.add(e..about = p.id..why = why ?? '${p.name}.'); } final told = t('${known(p)} is a child of ${known(up)}.', '${known(p)} ɗan ${known(up)} ne.');
      add(_pick(t('Whose child is ${gap(p)}?', 'Ɗan wa ne ${gap(p)}?'), known(up), others.map(known), pic: p.photo, pics: p.photo != null ? const {} : {for (final x in parents) known(x): x.photo}));
      if (p.photo != null) { add(_pick(t('Who is this?', 'Wane ne wannan?'), p.name, [...L, ...mix(near).take(8)].where((x) => x.sex == p.sex || x.sex == null).map((x) => x.name), pic: p.photo)); out.addAll(named1(p)); }
      if (sib.length > 2) { final i = sib.indexOf(p), from = max(0, min(i - 1, sib.length - 4)), row = sib.skip(from).take(4).toList(); if (row.map(gap).toSet().length == row.length) add(_pick(t('Who belongs in the empty place?', 'Wa ke da gurbin nan?'), gap(p), strangers, tree: (top: known(up), row: [for (final x in row) x.id == p.id ? null : gap(x)])), told); }
      final fake = mix(others).firstOrNull; if (fake != null) { final ok = _r.nextBool(), q = known(ok ? up : fake); add(Ex('truth', t('${gap(p)} is a child of $q.', '${gap(p)} ɗan $q ne.'), ok: ok), told); }
    }
    for (final q in mix(L.map((p) => p.parent).toSet()).take(2).map((x) => ix[x]).whereType<Person>()) { final all = ix.kidsOf(q.id).map(gap).toSet(), k = mix(all).take(4).toList(), no = mix(strangers.where((x) => !all.contains(x))).take(3).toList(); if (k.length > 1 && no.length > 1) out.add(Ex('multi', t('Touch every child of ${known(q)}', 'Taɓa duk ’ya’yan ${known(q)}'), items: mix([...k, ...no]), ok: k, why: hid, about: q.id)); }
    final here = ix[L.firstOrNull?.parent], o = mix(parents.where((x) => x.id != here?.id && ix.kidsOf(x.id).length > 1)).firstOrNull;
    if (here != null && o != null) { final A = ix.kidsOf(here.id).map(gap).toSet(), B = ix.kidsOf(o.id).map(gap).toSet(), a = mix(A.difference(B)).take(3).toList(), b = mix(B.difference(A)).take(3).toList(); if (a.length > 1 && b.length > 1) out.add(Ex('sort', t('Put each one with the right parent', 'Saka kowanne wajen mahaifinsa'), bins: [known(here), known(o)], sort: mix([for (final x in a) (x, 0), for (final x in b) (x, 1)]), why: hid, about: here.id)); }
    final pairs = <(String, String)>[]; for (final p in mix(L)) { final up = ix[p.parent]; if (up != null && pairs.length < 4 && !pairs.any((x) => x.$1 == gap(p) || x.$2 == known(up))) pairs.add((gap(p), known(up))); } if (pairs.length > 2) out.add(Ex('match', t('Match each child to the parent', 'Haɗa kowane ɗa da mahaifinsa'), pairs: pairs));
    return _some(out, 11); };
  List<List<Person>> cut(List<Person> L, int n) { final k = max(1, (L.length / n).round()), z = (L.length / k).ceil(); return [for (var i = 0; i * z < L.length; i++) L.sublist(i * z, min(L.length, i * z + z))]; }
  final order = me?.house == null ? H : [...H.where((h) => h.house == me!.house), ...H.where((h) => h.house != me!.house)], gen2 = ix.list.where((p) => p.gen == 2).toList(), gen3 = ix.list.where((p) => p.gen == 3).toList(), fathers = gen2.where((p) => ix.kidsOf(p.id).isNotEmpty).toList();
  for (final great in [false, true]) {
    final kind = great ? 'great' : 'grand', pre = great ? 't' : 'g'; if (off.contains(kind)) continue;
    for (final h in order) {
      final L = great ? ix.kidsOf(h.id).expand((p) => ix.kidsOf(p.id)).toList() : ix.kidsOf(h.id); if (L.length < 2) continue; final n = h.house, near = (great ? gen3 : gen2).where((p) => p.house != n).toList(), up = great ? [...fathers.where((p) => p.house == n), ...mix(fathers.where((p) => p.house != n)).take(12)] : big, bits = cut(L, great ? 6 : 5);
      units.add(Unit('$pre$n', t('House $n, ${known(h)}', 'Gida na $n, ${known(h)}'), great ? t('${L.length} great-grandchildren', '’Ya’yan jikoki ${L.length}') : t('${L.length} children', '’Ya’ya ${L.length}'), kind, [for (var i = 0; i < bits.length; i++) () { final x = bits[i], f = short(x.first.name); return Node('$pre$n-$i', x.length < 2 ? f : t('$f and ${x.length - 1} more', '$f da wasu ${x.length - 1}'), crowd(x, up, near), who: x.map((p) => p.id).toList()); }(), if (bits.length > 1) Node('$pre$n-all', t('The whole house', 'Duk gidan'), crowd(L, up, near))]));
    }
  }
  final ours = {'grand', 'great', 'forty', 'mothers', 'houses', 'kin', 'years', ...parts.map((p) => p['id']), '~off'};
  for (final String u in lessons.where((l) => l['live'] == true && !ours.contains(l['unit'])).map((l) => l['unit'] as String).toSet()) { final L = lessons.where((l) => l['live'] == true && l['unit'] == u).toList(); family(u, u, t('Written by the family', 'Iyali suka rubuta'), [for (var i = 0; i * 8 < L.length; i++) () { final id = 'own-$u-$i'; return Node(id.substring(0, min(90, id.length)), L.length > 8 ? t('Part ${i + 1}', 'Sashi na ${i + 1}') : u, () => mix(L.skip(i * 8).take(8).map(own).whereType<Ex>())); }()]); }
  final rank = {for (var i = 0; i < stages.length; i++) stages[i].id: i}, was = {for (var i = 0; i < units.length; i++) units[i]: i}; units.sort((a, b) { final d = rank[a.stage]! - rank[b.stage]!; return d != 0 ? d : was[a]! - was[b]!; }); for (var i = 0; i < units.length; i++) { units[i].hue = i; } return units;
}
/// Twenty questions from every corner of a stage, for its certificate.
List<Ex> exam(List<Unit> units, [int n = 20]) { final out = <Ex>[]; for (final x in mix(units.expand((u) => u.nodes)).take(16)) { out.addAll(mix(x.make()).take(3)); } return mix(out).take(n).toList(); }
/// What was missed before, asked again in new words.
List<Ex> again(List<String> ids, List<Unit> units) { final all = units.expand((u) => u.nodes).toList(); return mix(ids.expand((id) { for (final n in all) { if (n.id == id) return mix(n.make()).take(2); if (n.who.contains(id)) { final q = [...n.make(), ...n.make()].where((e) => e.about == id); if (q.isNotEmpty) return mix(q).take(2); } } return const <Ex>[]; })).take(15).toList(); }
/// Small slips of the finger are forgiven: accents, titles, capital letters, and one wrong letter in a longer word.
bool near(String a, String b) { String c(String s) => norm(plain(s.trim())).trim().replaceAll(RegExp(r'\s+'), ' '); final x = c(a), y = c(b); if (x == y) return true; if (y.length < 4 || (x.length - y.length).abs() > 1) return false; var i = 0; while (i < x.length && i < y.length && x[i] == y[i]) { i++; } var j = 0; while (j < min(x.length, y.length) - i && x[x.length - 1 - j] == y[y.length - 1 - j]) { j++; } return max(x.length, y.length) - i - j <= 1; }
