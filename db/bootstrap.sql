-- Run in psql with -v owner=AUTH_USER_UUID, once per new circle.
begin;
insert into haq.circles(name) values('Khushab pilot') returning id as cid \gset
select set_config('haq.circle', :'cid', true);
insert into haq.accounts(id,circle) values(:'owner',:'cid');
insert into haq.members(circle,body) values(:'cid',jsonb_build_object('id',:'owner','role','admin','saved','[]'::jsonb,'blocks','[]'::jsonb,'prefs','{}'::jsonb,'suspended',false));
commit;
