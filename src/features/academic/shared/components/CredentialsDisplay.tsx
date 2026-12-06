'use client';

import React, { useState } from 'react';
import { AlertCircle, Check, CheckCircle, Copy, Key, Printer, User } from 'lucide-react';
import { Button } from '@/shared/components/ui/Button/Button';
import { useAuth } from '@/shared/contexts/AuthContext';
import styles from './PersonDetails.module.css';

interface CredentialsDisplayProps {
    title: string;
    username: string;
    password: string;
    // ex.: "O professor" / "O aluno"
    personLabel: string;
    onClose: () => void;
}

const escapeHtml = (text: string) =>
    text.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] as string));

// Folha simples para entregar em mão; imprime num iframe escondido (sem janelas novas)
function printCredentials(data: { school: string; title: string; username: string; password: string; personLabel: string }) {
    const loginUrl = `${window.location.origin}/login`;
    const today = new Date().toLocaleDateString('pt-PT', { day: '2-digit', month: 'long', year: 'numeric' });
    const html = `<!doctype html><html lang="pt"><head><meta charset="utf-8"><title>Credenciais de acesso</title>
<style>
  @page { size: A5; margin: 16mm; }
  * { box-sizing: border-box; }
  body { font-family: Arial, Helvetica, sans-serif; color: #111827; margin: 0; }
  .school { font-size: 18px; font-weight: 600; }
  .muted { color: #6B7280; font-size: 12px; }
  h1 { font-size: 16px; margin: 22px 0 4px; }
  .box { margin-top: 16px; border: 1px solid #D1D5DB; border-radius: 10px; padding: 14px 16px; }
  .row { display: flex; justify-content: space-between; align-items: center; padding: 8px 0; }
  .row + .row { border-top: 1px dashed #E5E7EB; }
  .label { color: #6B7280; font-size: 13px; }
  .value { font-family: "Courier New", monospace; font-size: 17px; font-weight: 700; letter-spacing: 0.02em; }
  .note { margin-top: 16px; font-size: 13px; line-height: 1.5; }
  .note li { margin-bottom: 4px; }
  .sign { margin-top: 36px; display: flex; gap: 24px; font-size: 12px; color: #6B7280; }
  .sign div { flex: 1; border-top: 1px solid #9CA3AF; padding-top: 6px; }
</style></head><body>
  <div class="school">${escapeHtml(data.school)}</div>
  <div class="muted">${escapeHtml(today)}</div>
  <h1>Credenciais de acesso ao sistema</h1>
  <div class="muted">${escapeHtml(data.title)}</div>
  <div class="box">
    <div class="row"><span class="label">Endereço</span><span>${escapeHtml(loginUrl)}</span></div>
    <div class="row"><span class="label">Utilizador</span><span class="value">${escapeHtml(data.username)}</span></div>
    <div class="row"><span class="label">Senha temporária</span><span class="value">${escapeHtml(data.password)}</span></div>
  </div>
  <ul class="note">
    <li>${escapeHtml(data.personLabel)} terá de alterar a senha no primeiro acesso.</li>
    <li>Guarde esta folha num local seguro e não partilhe a senha.</li>
  </ul>
  <div class="sign"><div>Entregue por</div><div>Recebido por</div></div>
</body></html>`;
    const frame = document.createElement('iframe');
    frame.style.cssText = 'position:fixed;width:0;height:0;border:0;opacity:0;';
    document.body.appendChild(frame);
    const doc = frame.contentWindow?.document;
    if (!doc || !frame.contentWindow) return;
    doc.open();
    doc.write(html);
    doc.close();
    const win = frame.contentWindow;
    setTimeout(() => {
        win.focus();
        win.print();
        setTimeout(() => frame.remove(), 1000);
    }, 150);
}

// Credenciais geradas (criação do acesso ou nova senha), para copiar, imprimir e entregar
export const CredentialsDisplay: React.FC<CredentialsDisplayProps> = ({
    title,
    username,
    password,
    personLabel,
    onClose,
}) => {
    const [copied, setCopied] = useState<'username' | 'password' | null>(null);
    const { user } = useAuth();
    const school = user?.company?.name || 'Escola';

    const handleCopy = async (text: string, type: 'username' | 'password') => {
        try {
            await navigator.clipboard.writeText(text);
            setCopied(type);
            setTimeout(() => setCopied(null), 2000);
        } catch {
            // sem acesso à área de transferência: o texto continua visível
        }
    };

    return (
        <div className={styles.credentialsOverlay} role="dialog" aria-modal="true" aria-label={title}>
            <div className={styles.credentialsCard}>
                <div className={styles.credentialsSuccess}>
                    <CheckCircle size={48} className={styles.credentialsSuccessIcon} />
                    <h3 className={styles.credentialsTitle}>{title}</h3>
                    <p className={styles.credentialsSubtitle}>
                        Guarde estas credenciais e entregue-as em mão. A senha não volta a ser mostrada.
                    </p>
                </div>

                <div className={styles.credentialsItems}>
                    <div className={styles.credentialsItem}>
                        <div className={styles.credentialsItemLabel}>
                            <User size={14} />
                            <span>Utilizador</span>
                        </div>
                        <div className={styles.credentialsItemValue}>
                            <span className={styles.credentialsValue}>{username}</span>
                            <button
                                type="button"
                                className={styles.credentialsCopyBtn}
                                onClick={() => handleCopy(username, 'username')}
                                title="Copiar utilizador"
                            >
                                {copied === 'username' ? <Check size={16} className={styles.credentialsCopied} /> : <Copy size={16} />}
                            </button>
                        </div>
                    </div>

                    <div className={styles.credentialsItem}>
                        <div className={styles.credentialsItemLabel}>
                            <Key size={14} />
                            <span>Senha temporária</span>
                        </div>
                        <div className={styles.credentialsItemValue}>
                            <span className={styles.credentialsValue}>{password}</span>
                            <button
                                type="button"
                                className={styles.credentialsCopyBtn}
                                onClick={() => handleCopy(password, 'password')}
                                title="Copiar senha"
                            >
                                {copied === 'password' ? <Check size={16} className={styles.credentialsCopied} /> : <Copy size={16} />}
                            </button>
                        </div>
                    </div>
                </div>

                <div className={styles.credentialsWarning}>
                    <AlertCircle size={16} />
                    <span>{personLabel} terá de alterar a senha no primeiro acesso.</span>
                </div>

                <div className={styles.credentialsActions}>
                    <Button
                        variant="secondary"
                        icon={<Printer size={16} />}
                        onClick={() => printCredentials({ school, title, username, password, personLabel })}
                    >
                        Imprimir
                    </Button>
                    <Button variant="primary" onClick={onClose} className={styles.credentialsCloseBtn} fullWidth>
                        Entendi, continuar
                    </Button>
                </div>
            </div>
        </div>
    );
};
