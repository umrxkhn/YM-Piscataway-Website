# Architecture

- Keep the original single-page community site unchanged; implement Wrapped as standalone React routes without the site navbar or footer.
- Store Wrapped chapter content, participants, attendance, personalities, and matches in Lovable Cloud with RLS; expose a personal summary only through the `get_personal_wrapped_by_name` function, which never returns emails (owner chose name lookup over verification).
- Keep administrator authorization in `public.user_roles` and check it through `public.has_role`; never trust client-provided role claims.
- Generate Instagram Story summaries with the browser Canvas API so sharing works without another backend service.
- No admin UI for Wrapped: the owner sends statistics, attendance and photos in chat and the agent loads them into the Wrapped tables.
- Keep Merch as a static homepage section without newsletter signup or email functions, because the owner retired the newsletter.
