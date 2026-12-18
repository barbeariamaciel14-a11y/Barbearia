create extension if not exists btree_gist;
create table people(id serial primary key,name text not null,email text unique,cpf_hash text unique,pw text, recovery text, role text check(role in ('cliente','barbeiro','dono')),active boolean default true,rate int check(rate between 0 and 100) default 0);
create table sessions(token text primary key,uid int references people,until_at timestamptz default now()+interval '7 days');
create table items(id serial primary key,kind text,name text,amount int check(amount>=0),minutes int,detail text,active boolean default true);
create table config(id int primary key,info jsonb);
insert into config values(1,'{"points":0,"notice":0,"open":"","close":"","days":""}');
create table agenda(id serial primary key,client int references people,barber int references people not null,service int references items,label text,price int,rate int,t timestamp not null,finish timestamp not null,status text default 'reservado',check(t<finish),exclude using gist(barber with =,tsrange(t,finish) with &&) where(status!='cancelado'));
create index on agenda(client,t);
create table ledger(id serial primary key,uid int references people,booking int unique references agenda,reward int references items,label text,points int,created timestamp default localtimestamp);
create table payments(booking int primary key references agenda,amount int,commission int,created timestamp default localtimestamp);
create table audit(id serial primary key,actor int,action text,target text,created timestamptz default now());
create table attempts(k text primary key,n int);
create function allowed(who int,customer int,worker int) returns boolean language sql stable as $$select exists(select from people where active and id=who and (role='dono' or role='cliente' and id=customer or role='barbeiro' and id=worker))$$;
revoke all on all tables in schema public from public;

create table if not exists photos(id serial primary key, author int not null references people, title text not null, jpeg text not null, created timestamptz default now());

ALTER TABLE agenda ADD COLUMN IF NOT EXISTS guest_name text, ADD COLUMN IF NOT EXISTS guest_phone text;
