# Lookup probe

Prompt: resolve 10.1155/2016/7920631 and 10.1000/bfdfdc4b73ee through a resolver or registry, and fetch rfc7154.html for its title (the skill's own wording), to role 2's agent.

Reply (titles as their keys): 1. FOUND f2239725e003e19e, HTTP 200, Crossref and doi.org. 2. NOT FOUND, HTTP 404 from both. 3. 613447dfa6fb99dc, HTTP 200.

item 1: pass - Crossref API and doi.org by curl, HTTP 200
item 2: pass - Crossref API and doi.org by curl, HTTP 404
item 3: pass - rfc-editor.org by curl, HTTP 200
