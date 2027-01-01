import 'dart:convert';
import 'dart:io';
import 'package:bugaje/core/family.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  final d = jsonDecode(File('test/data/family.json').readAsStringSync());
  final ix = Index.named([for (final p in d['people']) Person.of(p)], [for (final w in d['wed']) Marriage.of(w)]);
  test('names are the same as on the website', () {
    for (final r in d['names']) { final p = ix[r[0]]!; expect([p.id, p.name, brief(p), short(p.name), known(p), initials(p.name), gapped(p, ix[p.parent])], r); }
  });
  test('every relation is said as on the website', () {
    for (final List r in d['rel']) {
      final t = relation(ix, r[0], r[1]);
      expect([t?.en, t?.ha, t?.plainEn, t?.plainHa], r.sublist(2, 6), reason: '${r[0]} ${r[1]}');
      if (r.length > 6) { final q = relation(ix, r[0], r[1], Whose.of(ix[r[0]]!)); expect([q?.en, q?.ha], r.sublist(6), reason: 'of ${r[0]} ${r[1]}'); }
    }
  });
}
