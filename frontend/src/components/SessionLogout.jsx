import React from 'react';
import { LogOut, ShieldAlert } from 'lucide-react';

const buttonStyle = {
    position: 'fixed',
    top: 'calc(var(--sat) + 12px)',
    right: '20px',
    zIndex: 250,
    display: 'inline-flex',
    alignItems: 'center',
    gap: '8px',
    padding: '10px 14px',
    borderRadius: '999px',
    border: '1px solid rgba(15, 118, 110, 0.14)',
    background: 'rgba(255, 255, 255, 0.94)',
    color: 'var(--deep-teal)',
    fontSize: '13px',
    fontWeight: 700,
    boxShadow: '0 14px 32px rgba(15, 23, 42, 0.12)',
    backdropFilter: 'blur(14px)',
    cursor: 'pointer'
};

const overlayStyle = {
    position: 'fixed',
    inset: 0,
    zIndex: 400,
    backgroundColor: 'rgba(15, 23, 42, 0.38)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '24px'
};

const modalStyle = {
    width: '100%',
    maxWidth: '380px',
    borderRadius: '24px',
    backgroundColor: '#fff',
    boxShadow: '0 24px 80px rgba(15, 23, 42, 0.2)',
    overflow: 'hidden'
};

const SessionLogout = ({ onRequestLogout, onCancelLogout, onConfirmLogout, confirmOpen = false }) => (
    <>
        <button
            type="button"
            onClick={onRequestLogout}
            style={buttonStyle}
            title="Log out"
        >
            <LogOut size={16} />
            <span>Log out</span>
        </button>

        {confirmOpen && (
            <div style={overlayStyle}>
                <div style={modalStyle}>
                    <div style={{
                        padding: '24px 24px 18px',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '14px'
                    }}>
                        <div style={{
                            width: '46px',
                            height: '46px',
                            borderRadius: '14px',
                            backgroundColor: '#FFF7ED',
                            color: '#C2410C',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center'
                        }}>
                            <ShieldAlert size={22} />
                        </div>

                        <div>
                            <div style={{
                                fontSize: '20px',
                                fontWeight: 800,
                                color: 'var(--text-dark)',
                                marginBottom: '6px'
                            }}>
                                Log out now?
                            </div>
                            <div style={{
                                fontSize: '14px',
                                lineHeight: 1.55,
                                color: 'var(--text-light)'
                            }}>
                                You will be signed out of Sahara on this device. Please confirm before we continue.
                            </div>
                        </div>
                    </div>

                    <div style={{
                        display: 'grid',
                        gridTemplateColumns: '1fr 1fr',
                        gap: '12px',
                        padding: '0 24px 24px'
                    }}>
                        <button
                            type="button"
                            onClick={onCancelLogout}
                            style={{
                                padding: '14px',
                                borderRadius: '14px',
                                border: '1px solid var(--border)',
                                backgroundColor: '#fff',
                                color: 'var(--text-dark)',
                                fontSize: '14px',
                                fontWeight: 700,
                                cursor: 'pointer'
                            }}
                        >
                            Cancel
                        </button>
                        <button
                            type="button"
                            onClick={onConfirmLogout}
                            style={{
                                padding: '14px',
                                borderRadius: '14px',
                                border: 'none',
                                backgroundColor: '#B91C1C',
                                color: '#fff',
                                fontSize: '14px',
                                fontWeight: 800,
                                cursor: 'pointer',
                                boxShadow: '0 12px 28px rgba(185, 28, 28, 0.22)'
                            }}
                        >
                            Yes, log out
                        </button>
                    </div>
                </div>
            </div>
        )}
    </>
);

export default SessionLogout;
