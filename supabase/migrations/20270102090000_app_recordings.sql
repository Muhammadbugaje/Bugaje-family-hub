-- The phone app records in M4A. Readings of the story made on a phone may be put on the open shelf too.
update storage.buckets set allowed_mime_types = array_append(allowed_mime_types, 'audio/mp4') where id = 'site' and not ('audio/mp4' = any(allowed_mime_types));
