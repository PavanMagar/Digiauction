# Table Structure – Digiauction

This document contains the detailed table structure of the Digiauction database. Each table lists its fields with data type, size, constraints and a short description, formatted so it can be directly copied into the project report.

---

## Table: profiles

| Field Name   | Data Type   | Size | Constraints                          | Description                                                  |
|--------------|-------------|------|--------------------------------------|--------------------------------------------------------------|
| id           | UUID        | 36   | Primary Key, Default: gen_random_uuid() | Unique ID of the profile record.                          |
| user_id      | UUID        | 36   | NOT NULL, Unique                     | References the authenticated user (auth.users.id).           |
| role         | ENUM        | —    | NOT NULL                             | Role of the user (organizer / team_owner / player).          |
| full_name    | TEXT        | —    | NOT NULL                             | Full display name of the user.                               |
| email        | TEXT        | —    | Nullable                             | Email address of the user.                                   |
| avatar_url   | TEXT        | —    | Nullable                             | Profile picture URL.                                         |
| org_name     | TEXT        | —    | Nullable                             | Organization name (for organizers / team owners).            |
| sports       | TEXT[]      | —    | Nullable                             | List of sports the user is associated with.                  |
| age          | INTEGER     | —    | Nullable                             | Age of the player.                                           |
| experience   | TEXT        | —    | Nullable                             | Playing experience details (for players).                    |
| skill        | TEXT        | —    | Nullable                             | Primary skill/role (e.g. Batsman, Bowler).                   |
| base_price   | BIGINT      | —    | Default: 100000                      | Default base auction price of the player.                    |
| player_code  | TEXT        | 8    | Default: random 8-char code          | Unique verification code for the player.                     |
| created_at   | TIMESTAMP   | —    | Default: now()                       | Record creation timestamp.                                   |
| updated_at   | TIMESTAMP   | —    | Default: now()                       | Last update timestamp.                                       |

---

## Table: user_roles

| Field Name | Data Type | Size | Constraints                          | Description                                            |
|------------|-----------|------|--------------------------------------|--------------------------------------------------------|
| id         | UUID      | 36   | Primary Key, Default: gen_random_uuid() | Unique ID of the role mapping.                      |
| user_id    | UUID      | 36   | NOT NULL, FK → auth.users(id)        | The user this role is assigned to.                     |
| role       | ENUM      | —    | NOT NULL, UNIQUE(user_id, role)      | Role assigned (organizer / team_owner / player).       |

---

## Table: tournaments

| Field Name              | Data Type | Size | Constraints                          | Description                                                       |
|-------------------------|-----------|------|--------------------------------------|-------------------------------------------------------------------|
| id                      | UUID      | 36   | Primary Key, Default: gen_random_uuid() | Unique tournament ID.                                          |
| organizer_id            | UUID      | 36   | NOT NULL                             | Organizer (user) who created the tournament.                      |
| name                    | TEXT      | —    | NOT NULL                             | Tournament name.                                                  |
| sports_type             | TEXT      | —    | NOT NULL                             | Sport for which the tournament is being held.                     |
| location                | TEXT      | —    | Nullable                             | Venue or city of the tournament.                                  |
| start_date              | DATE      | —    | NOT NULL                             | Tournament start date.                                            |
| end_date                | DATE      | —    | NOT NULL                             | Tournament end date.                                              |
| auction_date            | DATE      | —    | Nullable                             | Scheduled auction date.                                           |
| auction_time            | TIME      | —    | Nullable                             | Scheduled auction time.                                           |
| team_limit              | INTEGER   | —    | Default: 8                           | Maximum number of teams allowed.                                  |
| player_limit            | INTEGER   | —    | Default: 100                         | Maximum number of players allowed.                                |
| squad_limit             | INTEGER   | —    | Default: 15                          | Maximum squad size per team.                                      |
| team_purse              | BIGINT    | —    | Default: 10000000                    | Auction purse allotted to every team.                             |
| player_min_age          | INTEGER   | —    | Default: 16                          | Minimum allowed age of a player.                                  |
| player_max_age          | INTEGER   | —    | Default: 45                          | Maximum allowed age of a player.                                  |
| required_player_fields  | JSONB     | —    | Default: standard list               | Player registration fields required by the organizer.             |
| unique_code             | TEXT      | 8    | NOT NULL, Default: random 8-char code| Join code for the tournament.                                     |
| status                  | ENUM      | —    | Default: 'draft'                     | Tournament status (draft / live / completed).                     |
| created_at              | TIMESTAMP | —    | Default: now()                       | Record creation timestamp.                                        |
| updated_at              | TIMESTAMP | —    | Default: now()                       | Last update timestamp.                                            |

---

## Table: teams

| Field Name      | Data Type | Size | Constraints                          | Description                                              |
|-----------------|-----------|------|--------------------------------------|----------------------------------------------------------|
| id              | UUID      | 36   | Primary Key, Default: gen_random_uuid() | Unique team ID.                                       |
| owner_id        | UUID      | 36   | NOT NULL                             | User ID of the team owner.                               |
| tournament_id   | UUID      | 36   | NOT NULL, FK → tournaments(id)       | Tournament this team belongs to.                         |
| name            | TEXT      | —    | NOT NULL                             | Team name.                                               |
| description     | TEXT      | —    | Nullable                             | Short description of the team.                           |
| sports_type     | TEXT      | —    | NOT NULL                             | Sport the team participates in.                          |
| unique_code     | TEXT      | 8    | NOT NULL, Default: random 8-char code| Team verification / join code.                           |
| remaining_purse | BIGINT    | —    | Nullable                             | Amount left in the team's auction purse.                 |
| status          | ENUM      | —    | Default: 'pending'                   | Approval status (pending / approved / rejected).         |
| created_at      | TIMESTAMP | —    | Default: now()                       | Record creation timestamp.                               |
| updated_at      | TIMESTAMP | —    | Default: now()                       | Last update timestamp.                                   |

---

## Table: tournament_players

| Field Name       | Data Type | Size | Constraints                          | Description                                                  |
|------------------|-----------|------|--------------------------------------|--------------------------------------------------------------|
| id               | UUID      | 36   | Primary Key, Default: gen_random_uuid() | Unique registration ID.                                   |
| tournament_id    | UUID      | 36   | NOT NULL, FK → tournaments(id)       | Tournament the player has joined.                            |
| player_id        | UUID      | 36   | NOT NULL                             | User ID of the player.                                       |
| skill            | TEXT      | —    | Nullable                             | Player's skill/role for this tournament.                     |
| base_price       | BIGINT    | —    | Default: 100000                      | Base auction price of the player.                            |
| status           | ENUM      | —    | Default: 'pending'                   | Approval status (pending / approved / rejected).             |
| auction_status   | ENUM      | —    | Default: 'unsold'                    | Auction result (unsold / sold).                              |
| sold_to_team_id  | UUID      | 36   | Nullable, FK → teams(id)             | Team that bought the player (if sold).                       |
| sold_price       | BIGINT    | —    | Nullable                             | Final sold price of the player.                              |
| created_at       | TIMESTAMP | —    | Default: now()                       | Record creation timestamp.                                   |

---

## Table: auction_state

| Field Name             | Data Type | Size | Constraints                          | Description                                                  |
|------------------------|-----------|------|--------------------------------------|--------------------------------------------------------------|
| id                     | UUID      | 36   | Primary Key, Default: gen_random_uuid() | Unique auction state ID.                                  |
| tournament_id          | UUID      | 36   | NOT NULL, FK → tournaments(id)       | Tournament this auction state belongs to.                    |
| is_active              | BOOLEAN   | —    | NOT NULL, Default: false             | Indicates whether the auction is currently live.             |
| current_player_id      | UUID      | 36   | Nullable, FK → tournament_players(id)| Player currently up for auction.                             |
| highest_bid            | BIGINT    | —    | Default: 0                           | Highest active bid amount for the current player.            |
| highest_bidder_team_id | UUID      | 36   | Nullable, FK → teams(id)             | Team holding the current highest bid.                        |
| timer_duration         | INTEGER   | —    | NOT NULL, Default: 45                | Bid timer duration in seconds.                               |
| timer_started_at       | TIMESTAMP | —    | Nullable                             | Timestamp when the current bid timer started.                |
| created_at             | TIMESTAMP | —    | Default: now()                       | Record creation timestamp.                                   |
| updated_at             | TIMESTAMP | —    | Default: now()                       | Last update timestamp.                                       |

---

## Table: auction_bids

| Field Name    | Data Type | Size | Constraints                          | Description                                            |
|---------------|-----------|------|--------------------------------------|--------------------------------------------------------|
| id            | UUID      | 36   | Primary Key, Default: gen_random_uuid() | Unique bid ID.                                      |
| tournament_id | UUID      | 36   | NOT NULL, FK → tournaments(id)       | Tournament in which the bid was placed.                |
| player_id     | UUID      | 36   | NOT NULL, FK → tournament_players(id)| Player on whom the bid was placed.                     |
| team_id       | UUID      | 36   | NOT NULL, FK → teams(id)             | Team that placed the bid.                              |
| bid_amount    | BIGINT    | —    | NOT NULL                             | Bid amount in the smallest currency unit (paise).      |
| created_at    | TIMESTAMP | —    | Default: now()                       | Timestamp when the bid was placed.                     |

---

*End of document.*
