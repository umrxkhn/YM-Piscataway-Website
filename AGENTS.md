# Architecture

- Keep the original single-page community site unchanged; implement Wrapped as standalone React routes without the site navbar or footer.
- Store Wrapped chapter content, participants, attendance, personalities, and matches in Lovable Cloud with RLS; expose a personal summary only through the `get_personal_wrapped_by_name` function, which never returns emails (owner chose name lookup over verification).
- Personal Wrapped reads per-brother yearly totals from `wrapped_member_summaries` (admin-only RLS), because the owner supplies summaries without emails or per-event rows; the per-event tables stay unused until such data exists.
- Load owner-supplied roster data straight into the database, never into migrations or repo files, because it holds minors' names.
- Keep administrator authorization in `public.user_roles` and check it through `public.has_role`; never trust client-provided role claims.
- Personal Wrapped ends with See you in 2027 without sharing or download controls, because the owner wants a simple ending.
- No admin UI for Wrapped: the owner sends statistics, attendance and photos in chat and the agent loads them into the Wrapped tables.
- Keep Merch out of the routes and navigation because the owner removed the page entirely.
- Wrapped uses the `standalone-landing` viewport-centered layout and short-screen spacing so its landing content fits without ordinary page scrolling.
- Keep chapter playback a compact gold action and personal Unlock outlined within a matching dark panel, so the two paths have a clear visual hierarchy without an oversized banner.
- Wrapped uses fixed viewport-covering background layers with safe-area viewport support, so mobile backgrounds stay edge to edge as the browser height changes.
- Wrapped player measures its title bar and available content space, scaling only overflowing slide content, so both chapter and personal slides stay clear of controls on any screen size.
- Personal Wrapped ranking neighbours and the attendance twin come from `get_personal_wrapped_by_name` using yearly totals only; the twin is the closest total, never described as overlapping nights.
- Render the attendance twin with only the twin's name, large gold typography, the supplied comparison and a quiet edition label; omit the viewer's name and decorative cards to keep the reveal focused.
- Wrapped infographics are data, not code: a chapter slide's ranking or chart lives in the `wrapped_slides.chart` JSON column and is rendered by `WrappedChart`, so the owner's numbers change without a code change.
- Public Wrapped settings reads are scoped to the edition the page requests, with administrator-only reads for other editions; keep the current edition readable when unpublished so the page can respect its availability flag.
