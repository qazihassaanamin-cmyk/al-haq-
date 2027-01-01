begin;
create schema haq;
revoke all on schema haq from public;
create table haq.circles(id uuid primary key default gen_random_uuid(), name text not null, accepting boolean not null default true);
create table haq.accounts(id uuid primary key, circle uuid not null references haq.circles, unique(circle,id));
create table haq.invites(digest text primary key, circle uuid not null references haq.circles,expires timestamptz not null default now()+interval '3 days');
create table haq.throttle(bucket text primary key, n int not null,started timestamptz not null default now());
do $migration$
declare t text;
begin
foreach t in array array['members','posts','lines','holds','reports','messages','events','notifications','receipts'] loop
execute format('create table haq.%I(circle uuid not null references haq.circles, body jsonb not null, id uuid generated always as ((body->>''id'')::uuid) stored, primary key(circle,id))',t);
execute format('alter table haq.%I enable row level security',t);
execute format('alter table haq.%I force row level security',t);
execute format('create policy scoped on haq.%I using (circle=nullif(current_setting(''haq.circle'',true),'''')::uuid) with check (circle=nullif(current_setting(''haq.circle'',true),'''')::uuid)',t);
end loop;
end $migration$;
alter table haq.members add foreign key(circle,id) references haq.accounts(circle,id), add check(body->>'role' in ('member','coordinator','admin'));
alter table haq.posts add owner_id uuid generated always as ((body->>'owner')::uuid) stored, add foreign key(circle,owner_id) references haq.members(circle,id),add check(body->>'state' in ('submitted','clarify','hidden','closed','fulfilled','approved'));
alter table haq.lines add post_id uuid generated always as ((body->>'post')::uuid) stored,add foreign key(circle,post_id) references haq.posts(circle,id),add check((body->>'qty')::int between 1 and 10000000);
alter table haq.holds add line_id uuid generated always as ((body->>'line')::uuid) stored, add foreign key(circle,line_id) references haq.lines(circle,id), add check((body->>'qty')::int between 1 and 10000000), add check(body->>'state' in ('held','arranged','delivered','confirmed','released','disputed','expired'));
alter table haq.messages add thread_id uuid generated always as ((body->>'hold')::uuid) stored,add foreign key(circle,thread_id) references haq.holds(circle,id);
create unique index one_receipt on haq.receipts(circle,(body->>'user'),(body->>'key'));
create index board on haq.posts(circle,(body->>'state'));
create index by_category on haq.lines(circle,(body->>'cat'));
create index by_thread on haq.messages(circle,thread_id);
create function haq.fixed() returns trigger language plpgsql as $$begin raise exception 'audit is append only';end$$;
create trigger immutable before update or delete on haq.events for each row execute function haq.fixed();
revoke all on all tables in schema haq from public;
commit;
