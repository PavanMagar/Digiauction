# Project guidance

- Keep cross-table tournament visibility checks in narrowly scoped, fixed-search-path database helper functions so row-level access rules avoid recursive joins and rely on persisted organizer, team, and player relationships.