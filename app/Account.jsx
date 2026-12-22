import { useState, useEffect } from "react";
import { UserRound, ArrowRight } from "lucide-react";

export async function session(action = "", fields = {}) {
  const r = await fetch("/api/account", {
    cache:"no-store", redirect:"error", signal:globalThis.AbortSignal?.timeout?.(15000),
    ...(action ? {method:"POST", headers:{"Content-Type":"application/json"},
      body:JSON.stringify({action,...fields})} : {})
  });
  const data = await r.json();
  if (!r.ok) throw Error(data.reason);
  return data.user;
}

export default function Account({t,user,onChange,intent}) {
  const [register,toggle] = useState(false);
  const [busy,lock] = useState(false);
  const [error,fail] = useState("");
  const [allowance, setAllowance] = useState(null);
  useEffect(() => {
    setAllowance(null);
    if (!user) return;
    const controller = new AbortController();
    fetch("/api/makeup",{cache:"no-store",signal:controller.signal})
      .then(r=>r.ok?r.json():null).then(data=>{if(!controller.signal.aborted)setAllowance(data)})
      .catch(()=>{});
    return ()=>controller.abort();
  },[user]);
  const messages = {
    invalid:t("用户名或密码不正确","Incorrect username or password"),
    taken:t("该用户名已注册，请登录或更换用户名","Username taken. Sign in or choose another name."),
    rate:t("操作频繁，请稍后再试","Too many attempts. Try again later."),
    format:t("请检查用户名和密码格式","Check your username and password"),
    cookie:t("请允许本站使用 Cookie 后重试","Please enable cookies and retry"),
    offline:t("账号服务暂时不可用，请稍后重试","Account service unavailable. Please retry later.")
  };
  async function submit(event) {
    event.preventDefault();
    const fields=Object.fromEntries(new FormData(event.currentTarget));
    if(register && fields.password!==fields.repeat) return fail(t("两次输入的密码不同","Passwords do not match"));
    lock(true); fail("");
    try {
      const name = await session(user?"logout":register?"register":"login",
        user?{}:{username:fields.username.trim(),password:fields.password});
      if(name && await session()!==name) throw Error("cookie");
      onChange(name);
    } catch(e) {fail(messages[e.message]||messages.offline)}
    finally {lock(false)}
  }
  return <form className="account" onSubmit={submit}>
    <div className="identity"><span><UserRound size={22}/></span>
      <div><h3>{user || (register?t("创建账号","Create account"):t("登录 MakeU","Sign in to MakeU"))}</h3>
      <p>{user ? (allowance?.unlimited ? t("发型、试妆与诊断 · 不限次数","Unlimited hair and makeup") :
        allowance ? t("还可免费使用 "+allowance.remaining+" 次",allowance.remaining+" free uses remaining") : t("已登录","Signed in")) :
        intent ? t("登录后继续","Sign in to continue · ")+intent :
        t("每个账号共 3 次免费额度，发型、试妆与诊断共用","3 free hair or makeup sessions per account")}</p></div>
    </div>
    {!user && <fieldset key={String(register)} disabled={busy}>
      <label>{t("用户名","Username")}
        <input required name="username" autoComplete="username" maxLength={24} minLength={3}
          placeholder={t("3–24 位中文、字母、数字或下划线","3–24 letters, numbers or underscores")}/></label>
      <label>{t("密码","Password")}
        <input required type="password" name="password" minLength={10} maxLength={128}
          autoComplete={register?"new-password":"current-password"} placeholder={t("至少 10 个字符","At least 10 characters")}/></label>
      {register && <label>{t("确认密码","Confirm password")}
        <input required type="password" name="repeat" autoComplete="new-password" maxLength={128}/></label>}
      {register && <p>{t("请记好用户名和密码，暂不支持找回。账号信息存储在 Upstash，照片不存入账号库。","Save your login details. Password recovery is unavailable. Upstash stores account data only, without photos.")}</p>}
    </fieldset>}
    {error && <p role="alert">{error}</p>}
    <button className={user?"signout":"submit-account"} disabled={busy}>
      {busy?t("处理中…","Please wait…"):user?t("退出登录","Sign out"):register?t("注册并登录","Create account"):t("登录","Sign in")}
      {!busy && !user && <ArrowRight size={17}/>}
    </button>
    {!user && <button className="switch-account" disabled={busy} type="button" onClick={()=>{toggle(!register);fail("")}}>
      {register?t("已有账号？去登录","Already registered? Sign in"):t("没有账号？立即注册","New here? Create account")}
    </button>}
  </form>
}
