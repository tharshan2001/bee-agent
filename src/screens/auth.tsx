/** Signing in, a forgotten password, and setting or changing one. */
import { useEffect, useState, type FormEvent } from 'react';
import { HiOutlineArrowLeft } from 'react-icons/hi2';
import api from '../lib/api';
import { haptics, messageOf } from '../lib/util';
import { useAuth } from '../stores/auth';
import { toast } from '../stores/toast';
import { back } from '../nav/nav';
import Screen from '../ui/Screen';
import Mascot from '../ui/Mascot';
import { Button, Field, Link } from '../ui/controls';

const fail = (title: string) => { haptics.error(); toast.error(title); };

/** The server's rule for a new password. */
const RULE = '8 or more, with upper, lower, number and symbol';
const strong = (password: string) => password.length >= 8
  && /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]).+$/.test(password);

/** Staff sign-in for agents, a screen over the public shop. */
export function Login() {
  const login = useAuth((s) => s.login);
  const [forgot, setForgot] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [shown, setShown] = useState(false);
  const [typing, setTyping] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});

  if (forgot) return <Forgot onDone={() => history.back()} onLeft={() => setForgot(false)} />;

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (loading) return;
    const found: typeof errors = {};
    if (!email.trim()) found.email = 'Add your email';
    else if (!/^\S+@\S+\.\S+$/.test(email.trim())) found.email = 'Check the email address';
    if (!password) found.password = 'Add your password';
    else if (password.length < 6) found.password = 'That password is too short';
    setErrors(found);
    if (Object.keys(found).length) return;
    setLoading(true);
    try {
      await login(email.trim(), password);
      haptics.confirm();
    } catch (err) {
      const message = messageOf(err, (err as Error)?.message || 'Login failed');
      fail(message.startsWith('Invalid role for login') ? 'This app is for agents.' : message.replace('Exception: ', ''));
      setLoading(false);
    }
  }

  return (
    <form className="screen form" onSubmit={submit} noValidate>
      <div className="backrow">
        <button type="button" className="back" onClick={back} aria-label="Back">
          <HiOutlineArrowLeft size={22} /><h1>Agents</h1>
        </button>
      </div>
      <div className="scroll content middle">
        {/* Eyelids down while a hidden password is being typed. */}
        <Mascot mood="calm" height={170} eyesClosed={typing && !shown} />
        <h1 className="big">Sign in</h1>
        <Field label="Email" type="email" name="email" autoComplete="username" value={email} onValue={setEmail}
          error={errors.email} placeholder="name@example.com" autoCapitalize="none" />
        <Field label="Password" password name="password" autoComplete="current-password" value={password} onValue={setPassword}
          error={errors.password} onRevealChange={setShown} onFocus={() => setTyping(true)} onBlur={() => setTyping(false)}
          placeholder="Password" />
        <Link title="Forgot password?" onClick={() => setForgot(true)} />
      </div>
      <div className="footer"><Button type="submit" title="Sign in" loading={loading} /></div>
    </form>
  );
}

function Forgot({ onDone, onLeft }: { onDone: () => void; onLeft: () => void }) {
  // Its own history entry, so the phone's Back returns to signing in.
  useEffect(() => {
    if (!history.state?.sheet) history.pushState({ ...history.state, sheet: true }, '');
    window.addEventListener('popstate', onLeft);
    return () => window.removeEventListener('popstate', onLeft);
  }, [onLeft]);

  const [step, setStep] = useState<'email' | 'otp' | 'reset'>('email');
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [token, setToken] = useState('');
  const [password, setPassword] = useState('');
  const [again, setAgain] = useState('');
  const [loading, setLoading] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (loading) return;
    if (step === 'email' && !/^\S+@\S+\.\S+$/.test(email.trim())) return fail('Enter your email');
    if (step === 'otp' && !/^\d{6}$/.test(otp)) return fail('The code has 6 digits');
    if (step === 'reset') {
      if (!strong(password)) return fail(`Use ${RULE}`);
      if (password !== again) return fail('Passwords do not match');
    }
    setLoading(true);
    try {
      if (step === 'email') {
        await api.post('/auth/forgot-password', { email: email.trim() });
        toast.info('Code sent', 'Check your email and phone.');
        setStep('otp');
      } else if (step === 'otp') {
        const res = await api.post('/auth/verify-otp', { email: email.trim(), otp });
        const resetToken = res.data?.data?.resetToken;
        if (!resetToken) throw new Error();
        setToken(resetToken);
        setStep('reset');
      } else {
        await api.post('/auth/reset-password', { resetToken: token, newPassword: password });
        toast.success('Password reset', 'Please sign in.');
        onDone();
      }
      haptics.confirm();
    } catch (err) {
      fail(messageOf(err, { email: 'Could not send the code', otp: 'That code is not right', reset: 'Could not reset the password' }[step]));
    } finally {
      setLoading(false);
    }
  }

  const at = { email: 1, otp: 2, reset: 3 }[step];

  return (
    <form className="screen form" onSubmit={submit} noValidate>
      <div className="backrow"><button type="button" className="back" onClick={onDone} aria-label="Back"><HiOutlineArrowLeft size={22} /><h1>Reset password</h1></button></div>
      <div className="scroll content">
        <div className="segments" aria-label={`Step ${at} of 3`}>
          {[1, 2, 3].map((i) => <span key={i} className={i <= at ? 'done' : ''} />)}
        </div>
        {step === 'email' && (
          <>
            <h2 className="big">Your email</h2>
            <p className="muted">We will send you a 6-digit code.</p>
            <Field label="Email" type="email" autoComplete="username" value={email} onValue={setEmail}
              placeholder="name@example.com" autoCapitalize="none" />
          </>
        )}
        {step === 'otp' && (
          <>
            <h2 className="big">Enter the code</h2>
            <p className="muted">Sent to your email and phone.</p>
            <Field label="Code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} autoFocus
              value={otp} onValue={(v) => setOtp(v.replace(/\D/g, ''))} />
            <Link title="Use a different email" onClick={() => setStep('email')} />
          </>
        )}
        {step === 'reset' && (
          <>
            <h2 className="big">New password</h2>
            <p className="muted">{RULE}.</p>
            <Field label="New password" password autoComplete="new-password" value={password} onValue={setPassword} />
            <Field label="Type it again" password autoComplete="new-password" value={again} onValue={setAgain} />
          </>
        )}
      </div>
      <div className="footer">
        <Button type="submit" loading={loading}
          title={step === 'email' ? 'Send code' : step === 'otp' ? 'Verify code' : 'Save password'} />
      </div>
    </form>
  );
}

/** `first`: a temporary password must be replaced before anything else. */
export function Password({ first }: { first?: boolean }) {
  const passwordChanged = useAuth((s) => s.passwordChanged);
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [again, setAgain] = useState('');
  const [loading, setLoading] = useState(false);

  async function submit(event?: FormEvent) {
    event?.preventDefault();
    if (loading) return;
    if (!current || !next) return fail(!current ? (first ? 'Add the temporary password' : 'Add your current password') : 'Add a new password');
    if (!strong(next)) return fail(`Use ${RULE}`);
    if (next !== again) return fail('Passwords do not match');
    setLoading(true);
    try {
      await api.post('/auth/change-password', { currentPassword: current, newPassword: next });
      haptics.confirm();
      toast.success(first ? 'Password set' : 'Password changed');
      if (first) passwordChanged();
      else back();
    } catch (err) {
      fail(messageOf(err, 'Could not change the password'));
    } finally {
      setLoading(false);
    }
  }

  const fields = (
    <form onSubmit={submit} noValidate>
      {first && <><h1 className="big">Set your password</h1><p className="muted">Needed before your first order.</p></>}
      <Field label={first ? 'Temporary password' : 'Current password'} password autoComplete="current-password" value={current} onValue={setCurrent} />
      <Field label="New password" password autoComplete="new-password" value={next} onValue={setNext} />
      <p className="muted small gap">{RULE}.</p>
      <Field label="Type it again" password autoComplete="new-password" value={again} onValue={setAgain} />
      <button type="submit" hidden />
    </form>
  );

  return (
    <Screen back={first ? undefined : 'Change password'}
      footer={<Button title={first ? 'Set password' : 'Change password'} onClick={() => submit()} loading={loading} />}>
      {fields}
    </Screen>
  );
}
