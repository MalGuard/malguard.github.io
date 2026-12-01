begin;
alter table mcc_private.account_controls add column if not exists suspension_reason text;
alter table mcc_private.account_controls add column if not exists suspended_at timestamptz;
create table if not exists mcc_private.account_appeals (
 id uuid primary key default gen_random_uuid(),
 account_id uuid not null references mcc_private.account_subjects(account_id),
 revision bigint not null check(revision>=0),
 body text not null check(length(trim(body)) between 1 and 1500),
 created_at timestamptz not null default now(),
 owner_mail boolean, user_mail boolean,
 unique(account_id,revision)
);
alter table mcc_private.account_appeals enable row level security;
revoke all on mcc_private.account_appeals from public,anon,authenticated;
grant select,insert,update on mcc_private.account_appeals to service_role;
create or replace function public.mcc_account_admin(p_request uuid,p_account uuid,p_action text,p_message text default null)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare inserted uuid;
begin
 if p_action is null or p_action not in ('suspend','restore','message') then raise exception 'invalid action'; end if;
 if p_action='message' and (p_message is null or length(trim(p_message)) not between 1 and 2000) then raise exception 'invalid message'; end if;
 if p_action='suspend' and p_message is not null and length(trim(p_message)) not between 1 and 1000 then raise exception 'invalid reason'; end if;
 if p_action='restore' and p_message is not null then raise exception 'invalid message'; end if;
 if not exists(select 1 from mcc_private.account_subjects where account_id=p_account) then return jsonb_build_object('ok',false,'error','account_not_found'); end if;
 if exists(select 1 from mcc_private.account_subjects where account_id=p_account and lower(email)='contact@malguard.site') and p_action<>'message' then return jsonb_build_object('ok',false,'error','owner_protected'); end if;
 insert into mcc_private.account_action_requests(request_id,account_id,action) values(p_request,p_account,p_action) on conflict do nothing returning request_id into inserted;
 if inserted is null then return jsonb_build_object('ok',false,'error','duplicate_request'); end if;
 if p_action='message' then insert into mcc_private.account_notices(account_id,body) values(p_account,trim(p_message));
 else
  insert into mcc_private.account_controls(account_id) values(p_account) on conflict do nothing;
  update mcc_private.account_controls set status=case when p_action='suspend' then 'suspended' else 'active' end, session_revision=session_revision+1,updated_at=now(),
    suspension_reason=case when p_action='suspend' then nullif(trim(p_message),'') else null end,
    suspended_at=case when p_action='suspend' then now() else null end
    where account_id=p_account and status<>'soft_deleted' and status<>case when p_action='suspend' then 'suspended' else 'active' end;
  if not found then return jsonb_build_object('ok',false,'error','no_status_change'); end if;
  insert into mcc_private.operation_audit(request_id,operation,account_id,outcome) values(p_request,p_action,p_account,'succeeded');
 end if;
 return jsonb_build_object('ok',true);
end $$;
create or replace function public.mcc_account_state(p_email text,p_ack uuid default null)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare subject uuid; result jsonb;
begin
 select account_id into subject from mcc_private.account_subjects where email=lower(trim(p_email));
 if subject is null then return jsonb_build_object('status','unregistered','revision',0,'notices','[]'::jsonb); end if;
 if p_ack is not null then update mcc_private.account_notices set acknowledged_at=now() where id=p_ack and account_id=subject and acknowledged_at is null and not exists(select 1 from mcc_private.account_controls where account_id=subject and status<>'active'); end if;
 select jsonb_build_object('status',coalesce(c.status,'active'),'revision',coalesce(c.session_revision,0),
 'reason',case when c.status='suspended' then c.suspension_reason else null end,
 'suspendedAt',case when c.status='suspended' then c.suspended_at else null end,
 'appealSubmitted',exists(select 1 from mcc_private.account_appeals a where a.account_id=subject and a.revision=c.session_revision),
 'plan',case when c.plan_expires_at<=now() then 'free' else coalesce(c.plan,'free') end,
 'notices',coalesce((select jsonb_agg(x order by x->>'createdAt') from
  (select jsonb_build_object('id',id,'body',body,'createdAt',created_at) as x from mcc_private.account_notices where account_id=subject and acknowledged_at is null order by created_at,id limit 20) pending),'[]'::jsonb))
 into result from mcc_private.account_subjects s left join mcc_private.account_controls c on c.account_id=s.account_id where s.account_id=subject;
 return result;
end $$;
create or replace function public.mcc_submit_appeal(p_email text,p_revision bigint,p_body text)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare subject uuid; appeal_id uuid;
begin
 if p_body is null or length(trim(p_body)) not between 1 and 1500 then raise exception 'invalid appeal'; end if;
 select s.account_id into subject from mcc_private.account_subjects s join mcc_private.account_controls c on c.account_id=s.account_id where s.email=lower(trim(p_email)) and c.status='suspended' and c.session_revision=p_revision for update of c;
 if subject is null then return jsonb_build_object('ok',false,'error','not_suspended'); end if;
 insert into mcc_private.account_appeals(account_id,revision,body) values(subject,p_revision,trim(p_body)) on conflict(account_id,revision) do nothing returning id into appeal_id;
 if appeal_id is null then return jsonb_build_object('ok',false,'error','already_submitted'); end if;
 return jsonb_build_object('ok',true,'id',appeal_id);
end $$;
create or replace function public.mcc_appeal_delivery(p_id uuid,p_owner boolean,p_user boolean)
returns void language sql security definer set search_path=pg_catalog as $$
 update mcc_private.account_appeals set owner_mail=p_owner,user_mail=p_user where id=p_id;
$$;
revoke execute on function public.mcc_account_admin(uuid,uuid,text,text),public.mcc_account_state(text,uuid),public.mcc_submit_appeal(text,bigint,text),public.mcc_appeal_delivery(uuid,boolean,boolean) from public,anon,authenticated;
grant execute on function public.mcc_account_admin(uuid,uuid,text,text),public.mcc_account_state(text,uuid),public.mcc_submit_appeal(text,bigint,text),public.mcc_appeal_delivery(uuid,boolean,boolean) to service_role;
commit;