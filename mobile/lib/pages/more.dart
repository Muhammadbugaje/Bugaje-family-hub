import 'package:flutter/material.dart';
import '../core/store.dart';
import '../core/words.dart';
import '../ui/glass.dart';
import '../ui/kit.dart';
import '../ui/theme.dart';
import 'account.dart';
import 'family.dart';
import 'houses.dart';
import 'keeper.dart';
import 'meet.dart';
import 'photos.dart';
import 'related.dart';
import 'sounds.dart';
import 'tree.dart';
import 'web.dart';

class More extends StatelessWidget {
  const More({super.key});
  @override Widget build(BuildContext context) {
    final s = watch(context), i = context.ink, th = Theme.of(context).textTheme, door = s.members.where((m) => m['role'] == 'pending').length, heard = s.of('sounds').where((x) => x['live'] != true).length;
    final l = <(IconData, String, Widget)>[(Icons.account_tree_outlined, t('The tree', 'Bishiya'), const TreePage()), (Icons.other_houses_outlined, t('Houses', 'Gidaje'), const Houses()), (Icons.hub_outlined, t('How we are related', 'Alaƙarmu'), const Related()), (Icons.waving_hand_outlined, t('Get to know', 'Mu san juna'), const Meet()), (Icons.photo_library_outlined, t('Photographs', 'Hotuna'), const Photos()), (Icons.event_outlined, t('Gatherings', 'Taron zumunci'), const Gatherings()), (Icons.work_outline_rounded, t('Work', 'Aiki'), const Work()), (Icons.military_tech_outlined, t('Honours', 'Karramawa'), const Honours()), (Icons.place_outlined, t('Where we live', 'Inda muke'), const Places()), (Icons.campaign_outlined, t('Voice of the family', 'Muryar iyali'), const Voices()), (Icons.mic_none_rounded, t('Voices for the story', 'Muryoyin tarihi'), const Sounds()), (Icons.movie_outlined, t('The film', 'Fim ɗin'), Web('/film', title: t('The story as a film', 'Tarihi a fim'), dark: true))];
    Line to(String n, IconData ic, Widget p, [int c = 0]) => Line(n, left: Icon(ic), right: c > 0 ? Pill('$c', on: true) : null, onTap: () => go(context, p));
    return Leaf(tabbed: true, title: t('More', 'Ƙari'), children: [Lines(children: [Line(s.self?.name ?? s.name ?? '', sub: t('Account, language, light and dark', 'Asusu, harshe, haske da duhu'), left: Face(s.self, name: s.name), onTap: () => go(context, const Account()))]),
      LayoutBuilder(builder: (context, b) { final n = b.maxWidth > 560 ? 4 : 3, w = (b.maxWidth - 10 * (n - 1)) / n; return Wrap(spacing: 10, runSpacing: 10, children: [for (final (ic, name, p) in l) SizedBox(width: w, height: 112, child: Semantics(button: true, child: Press(onTap: () => go(context, p), child: Container(padding: const EdgeInsets.fromLTRB(8, 14, 8, 8), decoration: BoxDecoration(color: i.panel, borderRadius: BorderRadius.circular(24)), child: Column(children: [Icon(ic, color: i.accent, size: 29), const SizedBox(height: 9), Expanded(child: Text(name, textAlign: TextAlign.center, maxLines: 2, overflow: TextOverflow.ellipsis, style: th.bodyMedium!.copyWith(fontSize: 14.5, fontWeight: FontWeight.w600, height: 1.2)))])))))]); }), const SizedBox(height: 22),
      Lines(title: t('Looking after the records', 'Kula da bayanai'), children: [to(t('To settle', 'Abin warwarewa'), Icons.fact_check_outlined, const Settle(), s.waiting), if (s.admin) ...[to(t('Members', 'Mambobi'), Icons.key_rounded, const Members(), door), if (heard > 0) to(t('Recordings to hear', 'Naɗe-naɗen da za a saurara'), Icons.graphic_eq_rounded, const Sounds(), heard), to(t('Scripts for readers', 'Rubutun masu karatu'), Icons.description_outlined, Web('/home/sounds?t=scripts', title: t('Scripts', 'Rubutu'))), to(t('Written twice?', 'An rubuta sau biyu?'), Icons.people_alt_outlined, Web('/home/twins', title: t('Written twice?', 'An rubuta sau biyu?'))), to(t('Book studio', 'Ɗakin littafi'), Icons.menu_book_rounded, Web('/home/books', title: t('Book studio', 'Ɗakin littafi'))), to(t('Design and settings', 'Tsari da saituna'), Icons.tune_rounded, Web('/home/settings', title: t('Settings', 'Saituna')))]])]);
  }
}
