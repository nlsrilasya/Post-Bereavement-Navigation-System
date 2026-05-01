import React from 'react';
import {
    CheckCircle2,
    Circle,
    Clock3,
    PencilLine,
    RotateCcw,
    Trash2
} from 'lucide-react';

const TaskCard = ({
    icon,
    category,
    name,
    sub,
    status,
    isImportant,
    isUrgent,
    deadline,
    onClick,
    onEdit,
    onDelete,
    onToggleDone,
    statusUpdating = false
}) => {
    const getCategoryColor = () => {
        switch (category) {
            case 'bank': return '#E3F2FD';
            case 'insurance': return '#F3E5F5';
            case 'digital': return '#E8F5E9';
            case 'investment': return '#FFF3E0';
            case 'pension': return '#FCE4EC';
            case 'property': return '#E8EAF6';
            case 'tax': return '#FFF9C4';
            case 'legal': return '#F3E5F5';
            case 'utility': return '#E0F2F1';
            case 'government': return '#ECEFF1';
            default: return '#F5F5F5';
        }
    };

    const getStatusBadge = () => {
        switch (status) {
            case 'pending': return { bg: '#FFF3E0', color: '#E65100', text: 'Not Started' };
            case 'progress': return { bg: '#E3F2FD', color: '#1565C0', text: 'In Progress' };
            case 'submitted': return { bg: '#EDE7F6', color: '#4527A0', text: 'Submitted' };
            case 'done': return { bg: '#E8F5E9', color: '#2E7D32', text: 'Done' };
            default: return { bg: '#FFF3E0', color: '#E65100', text: 'Not Started' };
        }
    };

    const badge = getStatusBadge();
    const isDone = status === 'done';
    const priorityChip = isUrgent
        ? { label: 'Urgent', bg: '#FFF1F2', color: '#C62828', border: 'rgba(198, 40, 40, 0.14)' }
        : isImportant
        ? { label: 'Important', bg: '#FFF8E8', color: '#9A6700', border: 'rgba(154, 103, 0, 0.14)' }
        : null;

    const completionAction = isDone
        ? {
            label: statusUpdating ? 'Updating...' : 'Reopen task',
            Icon: statusUpdating ? Circle : RotateCcw,
            background: '#F4F7F6',
            color: '#335B5B',
            border: '1px solid rgba(51, 91, 91, 0.14)'
        }
        : {
            label: statusUpdating ? 'Saving...' : 'Mark done',
            Icon: statusUpdating ? Circle : CheckCircle2,
            background: 'var(--deep-teal)',
            color: '#fff',
            border: '1px solid rgba(18, 93, 93, 0.16)'
        };

    const secondaryButtonStyle = {
        display: 'inline-flex',
        alignItems: 'center',
        gap: '6px',
        borderRadius: '12px',
        border: '1px solid var(--border)',
        backgroundColor: '#fff',
        padding: '9px 12px',
        cursor: 'pointer',
        fontSize: '12px',
        fontWeight: 700,
        color: 'var(--text-dark)',
        transition: 'all 0.15s ease'
    };

    return (
        <div
            onClick={onClick}
            style={{
                background: isDone ? 'linear-gradient(180deg, #FFFFFF 0%, #F8FCFA 100%)' : '#fff',
                borderRadius: '18px',
                padding: '16px',
                display: 'flex',
                gap: '14px',
                boxShadow: isDone ? '0 8px 24px rgba(38, 84, 78, 0.07)' : 'var(--shadow-sm)',
                marginBottom: '10px',
                cursor: onClick ? 'pointer' : 'default',
                border: isUrgent
                    ? '1.5px solid #EF5350'
                    : isImportant
                    ? '1.5px solid var(--gold-light)'
                    : isDone
                    ? '1.5px solid rgba(46, 125, 50, 0.16)'
                    : '1px solid var(--border)',
                transition: 'transform 0.15s ease, box-shadow 0.15s ease, border-color 0.15s ease',
                position: 'relative',
                overflow: 'hidden'
            }}
        >
            <div style={{
                width: '46px',
                height: '46px',
                borderRadius: '14px',
                backgroundColor: getCategoryColor(),
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '22px',
                flexShrink: 0,
                marginTop: '2px',
                boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.7)'
            }}>
                {icon || 'T'}
            </div>

            <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'flex-start',
                    gap: '10px',
                    marginBottom: '8px',
                    flexWrap: 'wrap'
                }}>
                    <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{
                            fontSize: '15px',
                            fontWeight: 700,
                            color: 'var(--text-dark)',
                            marginBottom: '4px',
                            lineHeight: 1.35,
                            textDecoration: isDone ? 'line-through' : 'none',
                            opacity: isDone ? 0.72 : 1
                        }}>
                            {name}
                        </div>
                        <div style={{
                            fontSize: '13px',
                            color: 'var(--text-light)',
                            lineHeight: 1.45,
                            opacity: isDone ? 0.78 : 1
                        }}>
                            {sub}
                        </div>
                    </div>

                    <div style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                        flexWrap: 'wrap',
                        justifyContent: 'flex-end'
                    }}>
                        {priorityChip && (
                            <div style={{
                                padding: '5px 10px',
                                borderRadius: '999px',
                                backgroundColor: priorityChip.bg,
                                color: priorityChip.color,
                                border: `1px solid ${priorityChip.border}`,
                                fontSize: '11px',
                                fontWeight: 700,
                                whiteSpace: 'nowrap'
                            }}>
                                {priorityChip.label}
                            </div>
                        )}

                        <div style={{
                            padding: '5px 10px',
                            backgroundColor: badge.bg,
                            color: badge.color,
                            borderRadius: '999px',
                            fontSize: '11px',
                            fontWeight: 700,
                            whiteSpace: 'nowrap'
                        }}>
                            {badge.text}
                        </div>
                    </div>
                </div>

                <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    flexWrap: 'wrap',
                    marginBottom: '12px'
                }}>
                    {deadline && (
                        <div style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '6px',
                            padding: '7px 10px',
                            borderRadius: '999px',
                            backgroundColor: isUrgent ? '#FFF2F2' : '#FFF9EE',
                            color: isUrgent ? '#C62828' : '#8C6500',
                            border: `1px solid ${isUrgent ? 'rgba(198, 40, 40, 0.14)' : 'rgba(140, 101, 0, 0.14)'}`,
                            fontSize: '11px',
                            fontWeight: 700
                        }}>
                            <Clock3 size={13} />
                            <span>{deadline}</span>
                        </div>
                    )}

                    {isDone && (
                        <div style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '6px',
                            padding: '7px 10px',
                            borderRadius: '999px',
                            backgroundColor: '#EEF8F1',
                            color: '#2E7D32',
                            border: '1px solid rgba(46, 125, 50, 0.14)',
                            fontSize: '11px',
                            fontWeight: 700
                        }}>
                            <CheckCircle2 size={13} />
                            <span>Completed</span>
                        </div>
                    )}
                </div>

                <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '10px',
                    flexWrap: 'wrap'
                }}>
                    {onToggleDone && (
                        <button
                            type="button"
                            onClick={(e) => {
                                e.stopPropagation();
                                onToggleDone();
                            }}
                            disabled={statusUpdating}
                            style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '8px',
                                borderRadius: '14px',
                                border: completionAction.border,
                                backgroundColor: completionAction.background,
                                color: completionAction.color,
                                padding: '10px 14px',
                                cursor: statusUpdating ? 'wait' : 'pointer',
                                fontSize: '13px',
                                fontWeight: 800,
                                letterSpacing: '0.01em',
                                opacity: statusUpdating ? 0.78 : 1,
                                boxShadow: isDone ? 'none' : '0 10px 24px rgba(18, 93, 93, 0.18)'
                            }}
                            title={isDone ? 'Reopen task' : 'Mark task as done'}
                        >
                            <completionAction.Icon size={16} />
                            <span>{completionAction.label}</span>
                        </button>
                    )}

                    <div style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                        flexWrap: 'wrap',
                        marginLeft: 'auto'
                    }}>
                        {onEdit && (
                            <button
                                type="button"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    onEdit();
                                }}
                                style={secondaryButtonStyle}
                                title="Edit task"
                            >
                                <PencilLine size={14} />
                                <span>Edit</span>
                            </button>
                        )}

                        {onDelete && (
                            <button
                                type="button"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    onDelete();
                                }}
                                style={{
                                    ...secondaryButtonStyle,
                                    border: '1px solid rgba(211, 47, 47, 0.16)',
                                    backgroundColor: '#FFF8F8',
                                    color: '#C62828'
                                }}
                                title="Delete task"
                            >
                                <Trash2 size={14} />
                                <span>Delete</span>
                            </button>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default TaskCard;
