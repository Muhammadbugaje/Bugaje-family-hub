/// The family itself: people, full names, and how any two of them are related.
/// This follows the website's src/lib/family.ts word for word; test/family_test.dart checks that the two agree.
library;

typedef Rec = Map<String, dynamic>;

class Person {
  final String id, given;
  final String? byname, sex, parent, mother, note, noteHa, photo, place, work, surname, kidsSurname, spouse, bornOn, diedOn, birthPlace, marital, marriage, about, cv;
  final int? born, died, house;
  final int gen, order;
  final bool removed;
  final List<String> interests, openTo;
  String name;
  String? phone, email;
  bool share;
  Person({required this.id, required this.given, this.byname, this.sex, this.parent, this.mother, this.note, this.noteHa, this.photo, this.place, this.work, this.surname, this.kidsSurname, this.spouse, this.bornOn, this.diedOn, this.birthPlace, this.marital, this.marriage, this.about, this.cv, this.born, this.died, this.house, this.gen = 0, this.order = 0, this.removed = false, this.interests = const [], this.openTo = const [], this.phone, this.email, this.share = false}) : name = given;
  static List<String> ofList(dynamic x) => x is List ? x.map((e) => '$e').toList() : const [];
  factory Person.of(Rec r) => Person(id: r['id'], given: r['name'] ?? '', byname: r['byname'], sex: r['sex'], parent: r['parent'], mother: r['mother'], note: r['note'], noteHa: r['note_ha'] ?? r['noteHa'], photo: r['photo'], place: r['place'], work: r['work'], surname: r['surname'], kidsSurname: r['kids_surname'], spouse: r['spouse'], bornOn: r['born_on'], diedOn: r['died_on'], birthPlace: r['birth_place'], marital: r['marital'], marriage: r['marriage'], about: r['about'], cv: r['cv'], born: r['born'], died: r['died'], house: r['house'], gen: r['gen'] ?? 0, order: r['ord'] ?? r['order'] ?? 0, removed: r['removed'] == true, interests: ofList(r['interests']), openTo: ofList(r['open_to']));
  bool get f => sex == 'f';
  bool get m => sex == 'm';
}

class Marriage {
  final String id, person, spouse, status;
  final String? spouseId, place;
  final int? from, to;
  Marriage.of(Rec r) : id = '${r['id']}', person = r['person'], spouse = r['spouse'] ?? '', status = r['status'] ?? 'married', spouseId = r['spouse_id'], place = r['place'], from = r['year_from'], to = r['year_to'];
}

final _title = RegExp(r'^((Alhaji|Alh\.|Hajiya|Hajia|Malam|Malama|Mallam|Mal\.|Dr\.|Ass\. Prof\.|Assoc\. Prof\.|Prof\.|Engr\.|Arc\.|Barr\.|Justice|Major|ACP|CSP|Capt\.|Pharm\.|QS\.|Surv\.)\s+)+');
const familyName = 'Bugaje';
final _by = RegExp(r'\s*\(.*\)\s*$'), _sp = RegExp(r'\s+');

({String title, String core, String by}) nameParts(String n) {
  final title = _title.firstMatch(n)?[0] ?? '', rest = n.substring(title.length);
  return (title: title, core: rest.replaceFirst(_by, '').trim(), by: (_by.firstMatch(rest)?[0] ?? '').trim());
}

String bare(String n) => nameParts(n).core;
String firstName(String n) => nameParts(n).core.split(_sp).first;
Marriage? marriageOf(Person p, List<Marriage> wed) {
  for (final m in wed) { if (m.id == p.marriage) return m; }
  return wed.length == 1 ? wed.first : null;
}

/// A son's children carry his name. A daughter's children carry her husband's.
String lastName(Person p, Person? up, List<Marriage> wed) {
  if ((p.surname ?? '').isNotEmpty) return p.surname!;
  final core = nameParts(p.given).core, w = core.split(_sp);
  if (p.gen == 0 || w.length > 2 || core.contains(familyName)) return '';
  if ((up?.kidsSurname ?? '').isNotEmpty) return up!.kidsSurname!;
  if (p.gen == 1) return w.length > 1 ? familyName : 'Muhammad $familyName';
  if (up == null) return familyName;
  final second = w.length > 1 ? w[1] : null;
  if (up.f) {
    final h = marriageOf(p, wed)?.spouse ?? ((up.spouse ?? '').isNotEmpty && !RegExp(r',| and | da |&').hasMatch(up.spouse!) ? up.spouse! : '');
    final n = bare(h);
    return n.isNotEmpty && n.split(_sp).first != second ? n : n.isNotEmpty ? n.split(_sp).skip(1).join(' ') : familyName;
  }
  final f = firstName(up.given);
  return up.m && second != f ? '$f $familyName' : familyName;
}

/// Out of respect, each of the Magaji's own children is Alhaji or Hajiya, with any other title after it.
String _titled(Person p, String title) {
  if (p.gen != 1 || p.sex == null) return title.trim();
  final rest = title.replaceAll(RegExp(r'\b(Alhaji|Hajiya|Hajia|Malama|Malam|Mallam)\b|\b(Alh|Mal)\.'), '').replaceAll(_sp, ' ').trim();
  return '${p.f ? 'Hajiya' : 'Alhaji'} $rest'.trim();
}

String fullName(Person p, Person? up, List<Marriage> wed) { final x = nameParts(p.given); return [_titled(p, x.title), x.core, lastName(p, up, wed), x.by].where((s) => s.isNotEmpty).join(' '); }
String brief(Person p) {
  final core = nameParts(p.given).core, l = nameParts(p.name).core.split(_sp).last, n = l.isEmpty || core.endsWith(l) ? core : '$core $l';
  return p.gen == 1 && p.sex != null && core.isNotEmpty ? '${p.f ? 'Hajiya' : 'Alhaji'} $n' : n;
}
String plain(String n) => n.replaceFirst(_title, '');
/// For smaller places. Alhaji and Hajiya always stay, out of respect; other titles go.
String short(String n) { final h = RegExp(r'^(Alhaji|Hajiya) ').firstMatch(n)?[0] ?? ''; return h + plain(n.substring(h.length)); }
/// The whole name, and after it what people call them.
String known(Person p) => (p.byname ?? '').isNotEmpty && !plain(p.name).toLowerCase().contains(p.byname!.toLowerCase()) ? '${short(p.name)} (${p.byname})' : short(p.name);
/// The whole name with the parent's name taken out of it, for when the parent is the question.
String gapped(Person p, Person? up) { final f = firstName(up?.given ?? ''), n = short(p.name), i = f.isEmpty ? -1 : n.indexOf(' $f'); return i < 0 ? n : '${n.substring(0, i)} _____${n.substring(i + 1 + f.length)}'; }
String initials(String n) => plain(n).replaceFirst(RegExp(r'\(.*\)'), '').split(RegExp(r'[\s-]+')).where((w) => w.isNotEmpty).take(2).map((w) { final x = w.replaceFirst(RegExp("^['’]"), ''); return x.isEmpty ? '' : x.substring(0, 1).toUpperCase(); }).join();
String upper(String s) => s.replaceFirstMapped(RegExp(r"^([’']?)(.)"), (m) => '${m[1]}${m[2]!.toUpperCase()}');
final _marks = {'ɓ': 'b', 'ɗ': 'd', 'ƙ': 'k', 'ƴ': 'y', 'á': 'a', 'à': 'a', 'â': 'a', 'é': 'e', 'è': 'e', 'í': 'i', 'ó': 'o', 'ú': 'u'};
/// For finding names however they are typed.
String norm(String s) => s.toLowerCase().split('').map((c) => _marks[c] ?? c).join().replaceAll(RegExp("[’'`‘]"), '');

int? ageOf(Person p) {
  final end = p.diedOn != null ? DateTime.parse(p.diedOn!) : p.died != null ? DateTime(p.died!, 12, 31) : DateTime.now();
  if (p.bornOn != null) { final b = DateTime.parse(p.bornOn!); var a = end.year - b.year; if (end.month < b.month || (end.month == b.month && end.day < b.day)) a--; return a; }
  return p.born != null ? end.year - p.born! : null;
}
/// Contact details, work and meeting people are for grown-ups. A great-grandchild of unknown age counts as a child.
bool grown(Person p) { if (p.gen <= 1) return true; final a = p.bornOn != null ? ageOf(p) : p.born != null ? DateTime.now().year - p.born! - 1 : null; return a == null ? p.gen <= 2 : a >= 18; }

class Index {
  final List<Person> list;
  final Map<String, Person> by;
  final Map<String, List<Person>> kids;
  Index(this.list) : by = {for (final p in list) p.id: p}, kids = {} {
    for (final p in list) { if (p.parent != null) (kids[p.parent!] ??= []).add(p); }
    for (final k in kids.values) { k.sort((a, b) => a.order - b.order); }
  }
  /// Same people, each with a first and a last name.
  factory Index.named(List<Person> people, List<Marriage> wed) {
    final list = people.where((p) => !p.removed).toList(), ix = Index(list), w = <String, List<Marriage>>{};
    for (final m in wed) { (w[m.person] ??= []).add(m); }
    for (final p in list) { p.name = fullName(p, ix.by[p.parent], w[p.parent] ?? const []); }
    return ix;
  }
  Person? operator [](String? id) => id == null ? null : by[id];
  List<Person> kidsOf(String id) => kids[id] ?? const [];
  late final List<Person> houses = kidsOf('m').where((p) => p.house != null).toList();
  List<Person> line(String id) { final out = <Person>[]; var p = by[id]; var n = 0; while (p != null && n++ < 12) { out.insert(0, p); p = this[p.parent]; } return out; }
  int below(String id) => kidsOf(id).fold(0, (n, c) => n + 1 + below(c.id));
  /// Where someone lives. Nothing written means the same place as the parent.
  ({String place, Person? from})? home(Person p) { Person? q = p; var n = 0; while (q != null && q.gen > 0 && n++ < 8) { if ((q.place ?? '').isNotEmpty) return (place: q.place!, from: q.id == p.id ? null : q); q = this[q.parent]; } return null; }
}

/// Who is asking: "your", "Aisha's", or "their" when the name was already said.
class Whose {
  final String en, en2;
  final String Function(String w, bool fem) ha;
  const Whose(this.en, this.en2, this.ha);
  factory Whose.you(String? sex) => Whose('your', 'your', (w, fem) => '$w${fem ? 'r' : 'n'}${sex == 'f' ? 'ki' : 'ka'}');
  factory Whose.of(Person p) => Whose('${p.name}’s', _their(p), (w, fem) => '$w${fem ? 'r' : 'n'} ${p.name}');
  factory Whose.their(Person p) => Whose(_their(p), _their(p), (w, fem) => '$w${fem ? 'r' : 'n'}${p.f ? 'ta' : 'sa'}');
}
String _their(Person p) => p.f ? 'her' : p.m ? 'his' : 'their';

class Tie {
  final String en, ha, plainEn, plainHa;
  final Person? common;
  final List<Person> la, lb;
  const Tie(this.en, this.ha, this.plainEn, this.plainHa, this.common, this.la, this.lb);
  String say(bool hausa) => hausa ? ha : en;
  String bare(bool hausa) => hausa ? plainHa : plainEn;
}
typedef _H = (String, bool);

/// How b is related to a. A cousin's son is called just that, never a cousin.
Tie? relation(Index ix, String a, String b, [Whose? whose]) {
  final A = ix.by[a], B = ix.by[b];
  if (A == null || B == null) return null;
  if (a == b) return const Tie('the same person', 'mutum ɗaya ne', 'the same person', 'mutum ɗaya ne', null, [], []);
  final la = ix.line(a), lb = ix.line(b);
  var i = 0;
  while (i < la.length && i < lb.length && la[i].id == lb[i].id) { i++; }
  if (i == 0) return null;
  final common = la[i - 1], up = la.length - i, down = lb.length - i, w = whose ?? Whose.you(A.sex);
  String by(Person p, String m, String f, String n) => p.m ? m : p.f ? f : n;
  String great(int n) => n > 0 ? 'great-' * n : '';
  String kid(Person p, int n) => n == 1 ? by(p, 'son', 'daughter', 'child') : great(n - 2) + by(p, 'grandson', 'granddaughter', 'grandchild');
  String old(Person p, int n) => n == 1 ? by(p, 'father', 'mother', 'parent') : great(n - 2) + by(p, 'grandfather', 'grandmother', 'grandparent');
  String sib(Person p) => by(p, 'brother', 'sister', 'brother or sister');
  _H hKid(Person p, int n) => n == 1 ? (p.f ? ('’ya', true) : ('ɗa', false)) : n == 2 ? ('jika', p.f) : ('tattaɓa-kunne', false);
  _H hOld(Person p, int n) => n == 1 ? (p.f ? ('uwa', true) : ('uba', false)) : n == 2 ? ('kaka', p.f) : ('kakan kaka', false);
  _H hSib(Person p) => p.f ? ('’yar’uwa', true) : ('ɗan’uwa', false);
  String of(_H h, String rest) => '${h.$1}${h.$2 ? 'r' : 'n'} $rest';
  String own(_H h) => w.ha(h.$1, h.$2);
  _H uncle(Person parent, Person u) => parent.f ? (u.f ? ('inna', true) : ('kawu', false)) : u.f ? ('gwaggo', false) : ('baffa', false);
  (String, String) say(bool names) {
    String N(Person p) => names ? ' ${p.name}' : '';
    String H(Person p) => names ? ', ${p.name}' : '';
    if (up == 0) return ('${w.en} ${kid(B, down)}', own(hKid(B, down)));
    if (down == 0) return ('${w.en} ${old(B, up)}', own(hOld(B, up)));
    final sa = la[i], sb = lb[i]; // the brothers or sisters where the two lines part
    if (up == 1 && down == 1) {
      final full = sa.mother != null && sa.mother == sb.mother, half = sa.mother != null && sb.mother != null && !full;
      return ('${w.en} ${sib(B)}${full ? ', from the same mother and father' : half ? ', from the same father' : ''}', '${own(hSib(B))}${full ? ', uwa ɗaya uba ɗaya' : half ? ', uba ɗaya' : ''}');
    }
    if (up == 1) return ('the ${kid(B, down - 1)} of ${w.en} ${sib(sb)}${N(sb)}', '${of(hKid(B, down - 1), own(hSib(sb)))}${H(sb)}');
    final pa = la[la.length - 2];
    if (down == 1) {
      final h = hOld(pa, 1);
      return up == 2
          ? ('${w.en} ${by(B, 'uncle', 'aunt', 'uncle or aunt')}, the ${sib(B)} of ${w.en2} ${old(pa, 1)}${N(pa)}', '${own(uncle(pa, B))}, ${of(hSib(B), w.ha(h.$1, h.$2))}${H(pa)}')
          : ('the ${sib(B)} of ${w.en} ${old(sa, up - 1)}${N(sa)}', '${of(hSib(B), own(hOld(sa, up - 1)))}${H(sa)}');
    }
    String nth(int n) => '${n == 1 ? '' : n < 5 ? const ['', '', 'second ', 'third ', 'fourth '][n] : '${n}th '}cousin';
    if (down > up) {
      final c = lb[i - 1 + up];
      return ('the ${kid(B, down - up)} of ${w.en} ${nth(up - 1)}${N(c)}', names ? '${of(hKid(B, down - up), c.name)}, ${up == 2 ? of(hKid(c, 1), own(uncle(pa, sb))) : of(hKid(c, up - 1), of(hSib(sb), own(hOld(sa, up - 1))))}' : of(hKid(B, down - 1), up == 2 ? own(uncle(pa, sb)) : of(hSib(sb), own(hOld(sa, up - 1)))));
    }
    if (up > down) {
      final c = la[i - 1 + down];
      return ('the ${nth(down - 1)} of ${w.en} ${old(c, up - down)}${N(c)}', '${of(hKid(B, down - 1), of(hSib(sb), own(hOld(sa, up - 1))))}${names ? ', wato ɗan’uwan ${c.name}' : ''}');
    }
    return up == 2
        ? ('${w.en} cousin, the ${kid(B, 1)} of ${w.en2} ${old(pa, 1)}’s ${sib(sb)}${N(sb)}', '${of(hKid(B, 1), own(uncle(pa, sb)))}${H(sb)}')
        : ('${w.en} ${nth(up - 1)}: ${w.en2} ${old(sa, up - 1)}${N(sa)} and ${_their(B)} ${old(sb, down - 1)}${N(sb)} had the same father', '${of(hKid(B, down - 1), of(hSib(sb), own(hOld(sa, up - 1))))}${H(sb)}');
  }
  final x = say(true), y = say(false);
  return Tie(x.$1, x.$2, y.$1, y.$2, common, la, lb);
}
