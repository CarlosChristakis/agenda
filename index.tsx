import React, { useState, useEffect, useRef, useMemo } from 'react';
import { createRoot } from 'react-dom/client';

// Interfaces
interface User {
  username: string;
  password: string;
  role: 'admin' | 'user';
}

interface Subtask {
  id: number;
  text: string;
  completed: boolean;
}
interface Task {
  id: number;
  text: string;
  date: string;
  time: string;
  completed: boolean;
  priority: 'High' | 'Medium' | 'Low';
  reminder: number; // Minutes before due time. 0 = no reminder.
  subtasks: Subtask[];
  username: string; // The user this task belongs to
  assignedBy?: string; // The admin who assigned this task
  observation?: string;
}

// Helper function to get a date in YYYY-MM-DD format
const getTodayDateString = (date: Date = new Date()) => {
    const d = new Date(date); // create new date object to avoid mutation
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
};


const formatReminder = (minutes: number) => {
    if (minutes === 0) return '';
    if (minutes < 60) return `${minutes}min antes`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}h antes`;
    const days = Math.floor(hours / 24);
    return `${days}d antes`;
};

const isTaskOverdue = (task: Task): boolean => {
    if (task.completed) {
        return false;
    }
    const now = new Date();
    const dueDateTimeString = `${task.date}T${task.time || '00:00:00'}`;
    const dueDate = new Date(dueDateTimeString);
    return dueDate < now;
};

const BellIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" fill="#f59e0b" viewBox="0 0 16 16" style={{ verticalAlign: 'middle', marginRight: '4px' }}>
      <path d="M8 16a2 2 0 0 0 2-2H6a2 2 0 0 0 2 2m.995-14.901a1 1 0 1 0-1.99 0A5.002 5.002 0 0 0 3 6c0 1.098-.5 6-2 7h14c-1.5-1-2-5.902-2-7 0-2.42-1.72-4.44-4.005-4.901z"/>
    </svg>
);

const WarningIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" fill="currentColor" viewBox="0 0 16 16" style={{ verticalAlign: 'middle' }}>
      <path d="M8.982 1.566a1.13 1.13 0 0 0-1.96 0L.165 13.233c-.457.778.091 1.767.98 1.767h13.713c.889 0 1.438-.99.98-1.767L8.982 1.566zM8 5c.535 0 .954.462.9.995l-.35 3.507a.552.552 0 0 1-1.1 0L7.1 5.995A.905.905 0 0 1 8 5zm.002 6a1 1 0 1 1 0 2 1 1 0 0 1 0-2z"/>
    </svg>
);

// Styles object for a clean, modern UI
const styles: { [key: string]: React.CSSProperties } = {
    container: {
        backgroundColor: '#ffffff',
        padding: '2rem',
        borderRadius: '8px',
        boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)',
        position: 'relative',
    },
    header: {
        textAlign: 'center',
        marginBottom: '1rem',
        color: '#1a202c',
        fontSize: '2rem',
    },
    addTaskButton: {
        display: 'block',
        width: '100%',
        padding: '0.75rem 1.5rem',
        border: 'none',
        borderRadius: '4px',
        backgroundColor: '#4299e1',
        color: 'white',
        fontSize: '1rem',
        fontWeight: 500,
        cursor: 'pointer',
        transition: 'background-color 0.2s',
        marginBottom: '1.5rem',
    },
    input: {
        flexGrow: 1,
        padding: '0.75rem',
        border: '1px solid #cbd5e0',
        borderRadius: '4px',
        fontSize: '1rem',
        minWidth: '150px',
        width: '100%',
    },
    dateTimeInput: {
        padding: '0.75rem',
        border: '1px solid #cbd5e0',
        borderRadius: '4px',
        fontSize: '1rem',
        width: '100%',
    },
    prioritySelect: {
        padding: '0.75rem',
        border: '1px solid #cbd5e0',
        borderRadius: '4px',
        fontSize: '1rem',
        backgroundColor: 'white',
        width: '100%',
    },
    button: {
        padding: '0.75rem 1.5rem',
        border: 'none',
        borderRadius: '4px',
        backgroundColor: '#4299e1',
        color: 'white',
        fontSize: '1rem',
        fontWeight: 500,
        cursor: 'pointer',
        transition: 'background-color 0.2s',
    },
    confirmationMessage: {
        backgroundColor: '#c6f6d5',
        color: '#2f855a',
        padding: '1rem',
        borderRadius: '8px',
        textAlign: 'center',
        marginBottom: '1rem',
        transition: 'opacity 0.3s ease-out',
        fontWeight: 500,
    },
    infoSection: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '1rem',
        marginBottom: '1rem',
        padding: '1rem',
        backgroundColor: '#f7fafc',
        borderRadius: '8px',
        border: '1px solid #e2e8f0',
    },
    summary: {
        fontSize: '1rem',
        color: '#4a5568',
        lineHeight: 1.5,
    },
    logoutButton: {
        padding: '0.5rem 1rem',
        border: '1px solid #cbd5e0',
        borderRadius: '6px',
        background: 'transparent',
        color: '#4a5568',
        cursor: 'pointer',
        fontSize: '0.9rem',
        fontWeight: 500,
    },
    filterStatus: {
        padding: '0.75rem 1rem',
        backgroundColor: '#e2e8f0',
        borderRadius: '6px',
        fontSize: '0.9rem',
        color: '#2d3748',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: '1rem',
    },
    clearFilterButton: {
        background: 'none',
        border: 'none',
        color: '#4299e1',
        textDecoration: 'underline',
        cursor: 'pointer',
        fontWeight: 500,
        fontSize: '0.9rem',
    },
    sortControlsContainer: {
        display: 'flex',
        alignItems: 'center',
        gap: '0.75rem',
        padding: '0.5rem 1rem',
        marginBottom: '1rem',
        backgroundColor: '#f7fafc',
        borderRadius: '6px',
    },
    sortLabel: {
        fontSize: '0.9rem',
        fontWeight: 500,
        color: '#4a5568',
    },
    sortButton: {
        padding: '0.4rem 0.8rem',
        border: '1px solid #cbd5e0',
        borderRadius: '6px',
        background: 'white',
        color: '#4a5568',
        cursor: 'pointer',
        fontSize: '0.85rem',
        fontWeight: 500,
        display: 'flex',
        alignItems: 'center',
        gap: '0.25rem'
    },
    sortButtonActive: {
        backgroundColor: '#4299e1',
        color: 'white',
        borderColor: '#4299e1',
    },
    taskList: {
        listStyle: 'none',
        padding: 0,
    },
    taskItem: {
        display: 'flex',
        flexDirection: 'column',
        borderBottom: '1px solid #e2e8f0',
        transition: 'opacity 0.3s',
    },
    mainTaskRow: {
        display: 'flex',
        alignItems: 'center',
        padding: '1rem',
        gap: '1rem',
    },
    taskContent: {
        flexGrow: 1,
        display: 'flex',
        flexDirection: 'column',
        gap: '0.25rem',
    },
    taskText: {
        fontSize: '1rem',
        transition: 'text-decoration 0.3s',
    },
    subtaskProgress: {
      fontSize: '0.8rem',
      color: '#4a5568',
      fontWeight: 500,
      marginLeft: '0.5rem',
    },
    taskMetaContainer: {
        display: 'flex',
        alignItems: 'center',
        gap: '0.75rem',
        flexWrap: 'wrap',
        marginTop: '0.25rem',
    },
    overdueIndicator: {
        color: '#c53030',
        backgroundColor: '#fed7d7',
        padding: '0.25rem 0.5rem',
        borderRadius: '12px',
        fontSize: '0.9rem',
        fontWeight: 500,
        display: 'inline-flex',
        alignItems: 'center',
        gap: '4px',
    },
    taskDateTime: {
        fontSize: '0.9rem',
        color: '#718096',
        backgroundColor: '#edf2f7',
        padding: '0.25rem 0.5rem',
        borderRadius: '12px',
        whiteSpace: 'nowrap',
    },
    taskReminderInfo: {
        fontSize: '0.9rem',
        color: '#4a5568',
        backgroundColor: '#e2e8f0',
        padding: '0.25rem 0.5rem',
        borderRadius: '12px',
        whiteSpace: 'nowrap',
        display: 'inline-flex',
        alignItems: 'center',
    },
    assignedByInfo: {
        fontSize: '0.8rem',
        fontStyle: 'italic',
        color: '#4a5568',
        backgroundColor: '#E2E8F0',
        padding: '0.2rem 0.5rem',
        borderRadius: '10px',
    },
    assignedToInfo: {
        fontSize: '0.8rem',
        fontWeight: 500,
        color: '#2d3748',
        backgroundColor: '#CBD5E0',
        padding: '0.2rem 0.5rem',
        borderRadius: '10px',
    },
    taskPriority: {
        padding: '0.25rem 0.75rem',
        borderRadius: '12px',
        fontSize: '0.8rem',
        fontWeight: 500,
        whiteSpace: 'nowrap',
    },
    priorityHigh: {
        backgroundColor: '#FEE2E2',
        color: '#B91C1C',
        borderColor: '#FCA5A5'
    },
    priorityMedium: {
        backgroundColor: '#FEF3C7',
        color: '#B45309',
        borderColor: '#FCD34D'
    },
    priorityLow: {
        backgroundColor: '#D1FAE5',
        color: '#065F46',
        borderColor: '#6EE7B7'
    },
    deleteButton: {
        backgroundColor: 'transparent',
        color: '#e53e3e',
        border: 'none',
        borderRadius: '4px',
        padding: '0.5rem',
        cursor: 'pointer',
        lineHeight: 0,
    },
    iconButton: {
        backgroundColor: 'transparent',
        border: 'none',
        cursor: 'pointer',
        padding: '0.5rem',
        lineHeight: 0,
        color: '#718096',
    },
    checkbox: {
        width: '20px',
        height: '20px',
        cursor: 'pointer',
        accentColor: '#4299e1',
        flexShrink: 0,
    },
    noTasksMessage: {
        textAlign: 'center',
        color: '#718096',
        marginTop: '2rem',
        fontSize: '1.1rem',
    },
    notificationControl: {
        marginTop: '0.5rem',
    },
    notificationButton: {
        display: 'inline-flex',
        alignItems: 'center',
        gap: '0.5rem',
        padding: '0.5rem 1rem',
        border: '1px solid #63b3ed',
        borderRadius: '6px',
        background: 'transparent',
        color: '#3182ce',
        cursor: 'pointer',
        fontSize: '0.9rem',
        fontWeight: 500,
        transition: 'background-color 0.2s, color 0.2s',
    },
    notificationStatusText: {
        fontSize: '0.9rem',
        color: '#718096',
        fontStyle: 'italic',
    },
    observationContainer: {
        padding: '0.5rem 1rem 0.5rem 3.25rem',
        borderTop: '1px solid #e2e8f0',
    },
    observationText: {
        fontSize: '0.9rem',
        color: '#4a5568',
        whiteSpace: 'pre-wrap',
        fontStyle: 'italic',
        lineHeight: 1.5,
    },
    subtaskList: {
        listStyle: 'none',
        padding: '0.5rem 1rem 0.5rem 3.25rem',
        display: 'flex',
        flexDirection: 'column',
        gap: '0.5rem',
        borderTop: '1px solid #e2e8f0',
    },
    subtaskItem: {
        display: 'flex',
        alignItems: 'center',
        gap: '0.75rem',
        padding: '0.5rem',
        borderRadius: '4px',
        backgroundColor: '#f7fafc',
    },
    subtaskText: {
        flexGrow: 1,
        fontSize: '0.9rem',
        color: '#2d3748',
    },
    subtaskCheckbox: {
        width: '16px',
        height: '16px',
        cursor: 'pointer',
        accentColor: '#63b3ed',
        flexShrink: 0,
    },
    addSubtaskForm: {
        display: 'flex',
        gap: '0.5rem',
        padding: '0.5rem 1rem 1rem 3.25rem',
    },
    addSubtaskInput: {
        flexGrow: 1,
        padding: '0.5rem',
        border: '1px solid #e2e8f0',
        borderRadius: '4px',
        fontSize: '0.9rem',
    },
    addSubtaskButton: {
        padding: '0.5rem 1rem',
        border: 'none',
        borderRadius: '4px',
        backgroundColor: '#63b3ed',
        color: 'white',
        cursor: 'pointer',
        fontWeight: 500,
    },
    viewToggleContainer: {
        display: 'flex',
        justifyContent: 'center',
        gap: '0.5rem',
        marginBottom: '1.5rem',
    },
    viewToggleButton: {
        padding: '0.5rem 1rem',
        border: '1px solid #cbd5e0',
        borderRadius: '6px',
        background: 'transparent',
        color: '#4a5568',
        cursor: 'pointer',
        fontSize: '0.9rem',
        fontWeight: 500,
    },
    viewToggleButtonActive: {
        backgroundColor: '#4299e1',
        color: 'white',
        borderColor: '#4299e1',
    },
    calendarContainer: {
        marginTop: '1rem',
    },
    // Calendar Styles
    calendarHeader: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: '1rem',
    },
    calendarNavButton: {
        background: 'none',
        border: '1px solid #cbd5e0',
        borderRadius: '50%',
        width: '32px',
        height: '32px',
        cursor: 'pointer',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        color: '#4a5568',
    },
    calendarGrid: {
        display: 'grid',
        gridTemplateColumns: 'repeat(7, 1fr)',
        borderTop: '1px solid #e2e8f0',
    },
    calendarDayHeader: {
        textAlign: 'center',
        padding: '0.5rem 0',
        fontWeight: 500,
        color: '#718096',
        fontSize: '0.9rem',
        borderBottom: '1px solid #e2e8f0',
    },
    calendarCell: {
        borderBottom: '1px solid #e2e8f0',
        borderLeft: '1px solid #e2e8f0',
        padding: '0.5rem',
        minHeight: '120px',
        position: 'relative',
        display: 'flex',
        flexDirection: 'column',
        gap: '0.25rem',
    },
    calendarCellFirst: {
        borderLeft: 'none',
    },
    dayNumber: {
        fontSize: '0.9rem',
        fontWeight: 500,
        marginBottom: '0.25rem',
    },
    isToday: {
        backgroundColor: '#4299e1',
        color: 'white',
        borderRadius: '50%',
        width: '24px',
        height: '24px',
        display: 'inline-flex',
        justifyContent: 'center',
        alignItems: 'center',
    },
    notCurrentMonth: {
        color: '#a0aec0',
    },
    calendarTask: {
        padding: '0.25rem 0.5rem',
        borderRadius: '4px',
        fontSize: '0.8rem',
        cursor: 'pointer',
        overflow: 'hidden',
        textOverflow: 'ellipsis',
        whiteSpace: 'nowrap',
        border: '1px solid transparent'
    },
    // Modal Styles
    modalOverlay: {
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 1050,
    },
    modalContainer: {
        backgroundColor: 'white',
        padding: '2rem',
        borderRadius: '8px',
        boxShadow: '0 5px 15px rgba(0, 0, 0, 0.3)',
        width: '90%',
        maxWidth: '500px',
        position: 'relative',
    },
    modalHeader: {
        fontSize: '1.5rem',
        fontWeight: 'bold',
        marginBottom: '1.5rem',
        borderBottom: '1px solid #e2e8f0',
        paddingBottom: '1rem',
    },
    modalForm: {
        display: 'flex',
        flexDirection: 'column',
        gap: '1rem',
    },
    modalFormRow: {
        display: 'flex',
        gap: '1rem',
    },
    modalFormGroup: {
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        gap: '0.5rem',
    },
    modalLabel: {
        fontWeight: 500,
        fontSize: '0.9rem',
    },
    modalFooter: {
        display: 'flex',
        justifyContent: 'flex-end',
        gap: '1rem',
        marginTop: '2rem',
        paddingTop: '1rem',
        borderTop: '1px solid #e2e8f0',
    },
    modalButtonSecondary: {
        padding: '0.75rem 1.5rem',
        border: '1px solid #cbd5e0',
        borderRadius: '4px',
        backgroundColor: 'transparent',
        color: '#4a5568',
        fontSize: '1rem',
        fontWeight: 500,
        cursor: 'pointer',
    },
    // Login & Register Styles
    authContainer: {
        backgroundColor: '#ffffff',
        padding: '2rem',
        borderRadius: '8px',
        boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)',
        width: '100%',
        maxWidth: '400px',
        textAlign: 'center',
    },
    authHeader: {
        fontSize: '1.8rem',
        marginBottom: '1.5rem',
        color: '#1a202c',
    },
    authForm: {
        display: 'flex',
        flexDirection: 'column',
        gap: '1rem',
    },
    authInputGroup: {
        textAlign: 'left',
    },
    authLabel: {
        display: 'block',
        marginBottom: '0.5rem',
        fontWeight: 500,
        color: '#4a5568',
    },
    authInput: {
        width: '100%',
        padding: '0.75rem',
        border: '1px solid #cbd5e0',
        borderRadius: '4px',
        fontSize: '1rem',
    },
    authError: {
        color: '#c53030',
        marginTop: '0.5rem',
        fontSize: '0.9rem',
        height: '1.2rem'
    },
    authSuccess: {
        color: '#2f855a',
        backgroundColor: '#c6f6d5',
        padding: '0.75rem',
        borderRadius: '4px',
        marginBottom: '1rem',
        textAlign: 'center',
        fontSize: '0.9rem',
    },
    authButton: {
        width: '100%',
        padding: '0.75rem 1.5rem',
        border: 'none',
        borderRadius: '4px',
        backgroundColor: '#4299e1',
        color: 'white',
        fontSize: '1rem',
        fontWeight: 500,
        cursor: 'pointer',
        transition: 'background-color 0.2s',
        marginTop: '0.5rem',
    },
    authSwitchText: {
        marginTop: '1.5rem',
        fontSize: '0.9rem',
        color: '#4a5568',
    },
    authSwitchLink: {
        color: '#4299e1',
        fontWeight: 500,
        cursor: 'pointer',
        textDecoration: 'underline',
    },
};

const TaskItem = ({ 
    task, 
    onToggle, 
    onDelete, 
    onEdit,
    currentUser, 
    onAddSubtask,
    onToggleSubtask,
    onDeleteSubtask,
    onSetUserFilter,
}: { 
    task: Task, 
    onToggle: (id: number) => void, 
    onDelete: (id: number) => void, 
    onEdit: (task: Task) => void,
    currentUser: User,
    onAddSubtask: (taskId: number, text: string) => void,
    onToggleSubtask: (taskId: number, subtaskId: number) => void,
    onDeleteSubtask: (taskId: number, subtaskId: number) => void,
    onSetUserFilter: (username: string) => void;
}) => {
    const [isExpanded, setIsExpanded] = useState(false);
    const [newSubtaskText, setNewSubtaskText] = useState('');
    const [showAddSubtaskForm, setShowAddSubtaskForm] = useState(false);
    const overdue = isTaskOverdue(task);
    const priorityStyle = task.priority === 'High' ? styles.priorityHigh : task.priority === 'Medium' ? styles.priorityMedium : styles.priorityLow;

    const completedSubtasks = task.subtasks.filter(st => st.completed).length;

    const handleAddSubtask = (e: React.FormEvent) => {
        e.preventDefault();
        if (newSubtaskText.trim()) {
            onAddSubtask(task.id, newSubtaskText.trim());
            setNewSubtaskText('');
            setShowAddSubtaskForm(false);
        }
    };
    
    const handleContentClick = (e: React.MouseEvent) => {
        const target = e.target as HTMLElement;
        // Don't toggle if a specific clickable element (like the filter link) is clicked
        if (target.tagName === 'STRONG') {
            return;
        }
        onToggle(task.id);
    };

    return (
        <li style={{...styles.taskItem, opacity: task.completed ? 0.6 : 1, backgroundColor: isExpanded ? '#f7fafc' : 'transparent' }}>
            <div style={styles.mainTaskRow}>
                <input
                    type="checkbox"
                    checked={task.completed}
                    onChange={() => onToggle(task.id)}
                    style={styles.checkbox}
                    aria-label={`Marcar como ${task.completed ? 'não concluída' : 'concluída'}`}
                />
                <div style={{...styles.taskContent, cursor: 'pointer'}} onClick={handleContentClick}>
                    <span style={{...styles.taskText, textDecoration: task.completed ? 'line-through' : 'none'}}>
                        {task.text}
                        {task.subtasks.length > 0 && (
                            <span style={styles.subtaskProgress}>({completedSubtasks}/{task.subtasks.length})</span>
                        )}
                    </span>
                    <div style={styles.taskMetaContainer}>
                        {overdue && <span style={styles.overdueIndicator}><WarningIcon /> Atrasada</span>}
                        <span style={styles.taskDateTime}>{task.date} {task.time}</span>
                        <span style={{...styles.taskPriority, ...priorityStyle}}>{task.priority}</span>
                        {task.reminder > 0 && (
                            <span style={styles.taskReminderInfo}><BellIcon />{formatReminder(task.reminder)}</span>
                        )}
                         {currentUser.role === 'admin' && (
                             <span style={styles.assignedToInfo}>
                                Para: <strong 
                                    onClick={() => onSetUserFilter(task.username)} 
                                    style={{cursor: 'pointer', textDecoration: 'underline'}} 
                                    title={`Filtrar por ${task.username}`}
                                 >
                                    {task.username}
                                 </strong>
                             </span>
                         )}
                        {task.assignedBy && currentUser.role !== 'admin' && (
                            <span style={styles.assignedByInfo}>Atribuída por: {task.assignedBy}</span>
                        )}
                    </div>
                </div>
                 {(task.subtasks.length > 0 || task.observation) && (
                    <button onClick={() => setIsExpanded(!isExpanded)} style={styles.iconButton} aria-label={isExpanded ? "Esconder detalhes" : "Mostrar detalhes"}>
                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16" style={{ transition: 'transform 0.2s', transform: isExpanded ? 'rotate(180deg)' : 'rotate(0deg)' }}>
                          <path fillRule="evenodd" d="M1.646 4.646a.5.5 0 0 1 .708 0L8 10.293l5.646-5.647a.5.5 0 0 1 .708.708l-6 6a.5.5 0 0 1-.708 0l-6-6a.5.5 0 0 1 0-.708z"/>
                        </svg>
                    </button>
                )}
                <button onClick={() => onEdit(task)} style={styles.iconButton} aria-label="Editar tarefa">
                    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" fill="currentColor" viewBox="0 0 16 16">
                      <path d="M15.502 1.94a.5.5 0 0 1 0 .706L14.459 3.69l-2-2L13.502.646a.5.5 0 0 1 .707 0l1.293 1.293zm-1.75 2.456-2-2L4.939 9.21a.5.5 0 0 0-.121.196l-.805 2.414a.25.25 0 0 0 .316.316l2.414-.805a.5.5 0 0 0 .196-.121l6.858-6.858z"/>
                      <path fillRule="evenodd" d="M1 13.5A1.5 1.5 0 0 0 2.5 15h11a1.5 1.5 0 0 0 1.5-1.5v-6a.5.5 0 0 0-1 0v6a.5.5 0 0 1-.5.5h-11a.5.5 0 0 1-.5-.5v-11a.5.5 0 0 1 .5-.5H9a.5.5 0 0 0 0-1H2.5A1.5 1.5 0 0 0 1 2.5v11z"/>
                    </svg>
                </button>
                <button onClick={() => onDelete(task.id)} style={styles.deleteButton} aria-label="Deletar tarefa">
                    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" fill="currentColor" viewBox="0 0 16 16">
                        <path d="M5.5 5.5A.5.5 0 0 1 6 6v6a.5.5 0 0 1-1 0V6a.5.5 0 0 1 .5-.5zm2.5 0a.5.5 0 0 1 .5.5v6a.5.5 0 0 1-1 0V6a.5.5 0 0 1 .5-.5zm3 .5a.5.5 0 0 0-1 0v6a.5.5 0 0 0 1 0V6z"/>
                        <path fillRule="evenodd" d="M14.5 3a1 1 0 0 1-1 1H13v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V4h-.5a1 1 0 0 1-1-1V2a1 1 0 0 1 1-1H6a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1h3.5a1 1 0 0 1 1 1v1zM4.118 4 4 4.059V13a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1V4.059L11.882 4H4.118zM2.5 3V2h11v1h-11z"/>
                    </svg>
                </button>
            </div>
            {isExpanded && (
                <div>
                     {task.observation && (
                        <div style={styles.observationContainer}>
                            <div>
                                <p style={{ fontWeight: 500, fontStyle: 'normal', color: '#2d3748', marginBottom: '4px' }}>Observação:</p>
                                <p style={styles.observationText}>{task.observation}</p>
                            </div>
                        </div>
                    )}
                    {task.subtasks.length > 0 && (
                        <ul style={styles.subtaskList}>
                            {task.subtasks.map(subtask => (
                                <li key={subtask.id} style={styles.subtaskItem}>
                                    <input
                                        type="checkbox"
                                        checked={subtask.completed}
                                        onChange={() => onToggleSubtask(task.id, subtask.id)}
                                        style={styles.subtaskCheckbox}
                                    />
                                    <span style={{ ...styles.subtaskText, textDecoration: subtask.completed ? 'line-through' : 'none' }}>
                                        {subtask.text}
                                    </span>
                                    <button onClick={() => onDeleteSubtask(task.id, subtask.id)} style={{...styles.deleteButton, color: '#a0aec0' }} aria-label="Deletar subtarefa">
                                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16">
                                            <path d="M5.5 5.5A.5.5 0 0 1 6 6v6a.5.5 0 0 1-1 0V6a.5.5 0 0 1 .5-.5zm2.5 0a.5.5 0 0 1 .5.5v6a.5.5 0 0 1-1 0V6a.5.5 0 0 1 .5-.5zm3 .5a.5.5 0 0 0-1 0v6a.5.5 0 0 0 1 0V6z"/>
                                            <path fillRule="evenodd" d="M14.5 3a1 1 0 0 1-1 1H13v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V4h-.5a1 1 0 0 1-1-1V2a1 1 0 0 1 1-1H6a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1h3.5a1 1 0 0 1 1 1v1zM4.118 4 4 4.059V13a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1V4.059L11.882 4H4.118zM2.5 3V2h11v1h-11z"/>
                                        </svg>
                                    </button>
                                </li>
                            ))}
                        </ul>
                    )}
                    {showAddSubtaskForm ? (
                        <form onSubmit={handleAddSubtask} style={styles.addSubtaskForm}>
                            <input
                                type="text"
                                value={newSubtaskText}
                                onChange={e => setNewSubtaskText(e.target.value)}
                                style={styles.addSubtaskInput}
                                placeholder="Adicionar nova subtarefa..."
                                autoFocus
                            />
                            <button type="submit" style={styles.addSubtaskButton}>Adicionar</button>
                            <button
                                type="button"
                                onClick={() => { setShowAddSubtaskForm(false); setNewSubtaskText(''); }}
                                style={{...styles.modalButtonSecondary, padding: '0.5rem 1rem'}}
                            >
                                Cancelar
                            </button>
                        </form>
                    ) : (
                        <div style={{ padding: '0.5rem 1rem 1rem 3.25rem' }}>
                            <button 
                                onClick={() => setShowAddSubtaskForm(true)} 
                                style={{...styles.addSubtaskButton, display: 'inline-flex', alignItems: 'center', gap: '4px'}}
                            >
                                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16">
                                  <path d="M8 4a.5.5 0 0 1 .5.5v3h3a.5.5 0 0 1 0 1h-3v3a.5.5 0 0 1-1 0v-3h-3a.5.5 0 0 1 0-1h3v-3A.5.5 0 0 1 8 4z"/>
                                </svg>
                                Adicionar Subtarefa
                            </button>
                        </div>
                    )}
                </div>
            )}
        </li>
    );
};

const CalendarView = ({ tasks, onTaskClick }: { tasks: Task[], onTaskClick: (task: Task) => void }) => {
    const [currentDate, setCurrentDate] = useState(new Date());

    const tasksByDate = useMemo(() => {
        const grouped: { [key: string]: Task[] } = {};
        tasks.forEach(task => {
            if (!grouped[task.date]) {
                grouped[task.date] = [];
            }
            grouped[task.date].push(task);
        });
        return grouped;
    }, [tasks]);

    const startOfMonth = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1);
    const endOfMonth = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0);
    const startDate = new Date(startOfMonth);
    startDate.setDate(startDate.getDate() - startDate.getDay()); // Start from Sunday
    const endDate = new Date(endOfMonth);
    if (endDate.getDay() !== 6) {
       endDate.setDate(endDate.getDate() + (6 - endDate.getDay())); // End on Saturday
    }

    const days = [];
    let day = new Date(startDate);
    while (day <= endDate) {
        days.push(new Date(day));
        day.setDate(day.getDate() + 1);
    }
    
    const today = new Date();
    today.setHours(0,0,0,0);

    const goToPrevMonth = () => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));
    const goToNextMonth = () => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));

    const dayNames = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

    return (
        <div style={styles.calendarContainer}>
            <div style={styles.calendarHeader}>
                <button onClick={goToPrevMonth} style={styles.calendarNavButton} aria-label="Mês anterior">
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16"><path fillRule="evenodd" d="M11.354 1.646a.5.5 0 0 1 0 .708L5.707 8l5.647 5.646a.5.5 0 0 1-.708.708l-6-6a.5.5 0 0 1 0-.708l6-6a.5.5 0 0 1 .708 0z"/></svg>
                </button>
                <h2 style={{textTransform: 'capitalize'}}>{currentDate.toLocaleString('pt-BR', { month: 'long', year: 'numeric' })}</h2>
                <button onClick={goToNextMonth} style={styles.calendarNavButton} aria-label="Próximo mês">
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16"><path fillRule="evenodd" d="M4.646 1.646a.5.5 0 0 1 .708 0l6 6a.5.5 0 0 1 0 .708l-6 6a.5.5 0 0 1-.708-.708L10.293 8 4.646 2.354a.5.5 0 0 1 0-.708z"/></svg>
                </button>
            </div>
            <div style={styles.calendarGrid}>
                {dayNames.map(d => <div key={d} style={styles.calendarDayHeader}>{d}</div>)}
                {days.map((d, index) => {
                    const dateString = getTodayDateString(d);
                    const dayTasks = tasksByDate[dateString] || [];
                    const isCurrentMonth = d.getMonth() === currentDate.getMonth();
                    const isTodayFlag = d.getTime() === today.getTime();
                    
                    return (
                        <div key={d.toString()} style={{ ...styles.calendarCell, ...(index % 7 === 0 ? styles.calendarCellFirst : {})}}>
                           <div style={{ ...styles.dayNumber, ...(!isCurrentMonth && styles.notCurrentMonth) }}>
                                <span style={isTodayFlag ? styles.isToday : {}}>{d.getDate()}</span>
                           </div>
                           {dayTasks.map(task => {
                               const priorityStyle = task.priority === 'High' ? styles.priorityHigh : task.priority === 'Medium' ? styles.priorityMedium : styles.priorityLow;
                               return (
                                   <div 
                                     key={task.id} 
                                     onClick={() => onTaskClick(task)}
                                     style={{...styles.calendarTask, ...priorityStyle, backgroundColor: 'transparent', border: `2px solid ${priorityStyle.borderColor}`}}
                                     title={task.text}
                                   >
                                       {task.text}
                                   </div>
                               );
                           })}
                        </div>
                    );
                })}
            </div>
        </div>
    );
};

const TaskModal = ({ onClose, onSave, task: existingTask, currentUser, users }: { onClose: () => void, onSave: (taskData: Omit<Task, 'id' | 'subtasks' | 'assignedBy'>, id?: number) => void, task?: Task | null, currentUser: User, users: User[] }) => {
    const [text, setText] = useState(existingTask?.text || '');
    const [date, setDate] = useState(existingTask?.date || getTodayDateString());
    const [time, setTime] = useState(existingTask?.time || '09:00');
    const [priority, setPriority] = useState<Task['priority']>(existingTask?.priority || 'Medium');
    const [reminder, setReminder] = useState(existingTask?.reminder || 0);
    const [assignedTo, setAssignedTo] = useState(existingTask?.username || currentUser.username);
    const [observation, setObservation] = useState(existingTask?.observation || '');

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!text) return;
        onSave({ text, date, time, completed: existingTask?.completed || false, priority, reminder, username: assignedTo, observation }, existingTask?.id);
    };

    return (
        <div style={styles.modalOverlay} onClick={onClose}>
            <div style={styles.modalContainer} onClick={(e) => e.stopPropagation()}>
                <h2 style={styles.modalHeader}>{existingTask ? 'Editar Tarefa' : 'Nova Tarefa'}</h2>
                <form onSubmit={handleSubmit} style={styles.modalForm}>
                    <div style={styles.modalFormGroup}>
                        <label htmlFor="taskText" style={styles.modalLabel}>Tarefa</label>
                        <input
                            id="taskText"
                            type="text"
                            value={text}
                            onChange={(e) => setText(e.target.value)}
                            style={styles.input}
                            placeholder="O que você precisa fazer?"
                            required
                        />
                    </div>
                    <div style={styles.modalFormRow}>
                        <div style={styles.modalFormGroup}>
                            <label htmlFor="taskDate" style={styles.modalLabel}>Data</label>
                            <input
                                id="taskDate"
                                type="date"
                                value={date}
                                onChange={(e) => setDate(e.target.value)}
                                style={styles.dateTimeInput}
                                required
                            />
                        </div>
                        <div style={styles.modalFormGroup}>
                            <label htmlFor="taskTime" style={styles.modalLabel}>Hora</label>
                            <input
                                id="taskTime"
                                type="time"
                                value={time}
                                onChange={(e) => setTime(e.target.value)}
                                style={styles.dateTimeInput}
                                required
                            />
                        </div>
                    </div>
                    <div style={styles.modalFormRow}>
                        <div style={styles.modalFormGroup}>
                            <label htmlFor="taskPriority" style={styles.modalLabel}>Prioridade</label>
                            <select
                                id="taskPriority"
                                value={priority}
                                onChange={(e) => setPriority(e.target.value as Task['priority'])}
                                style={styles.prioritySelect}
                            >
                                <option value="High">Alta</option>
                                <option value="Medium">Média</option>
                                <option value="Low">Baixa</option>
                            </select>
                        </div>
                        <div style={styles.modalFormGroup}>
                            <label htmlFor="taskReminder" style={styles.modalLabel}>Lembrete</label>
                            <select
                                id="taskReminder"
                                value={reminder}
                                onChange={(e) => setReminder(Number(e.target.value))}
                                style={styles.prioritySelect}
                            >
                                <option value={0}>Nenhum</option>
                                <option value={5}>5 min antes</option>
                                <option value={15}>15 min antes</option>
                                <option value={60}>1 hora antes</option>
                                <option value={1440}>1 dia antes</option>
                            </select>
                        </div>
                    </div>
                     <div style={styles.modalFormGroup}>
                        <label htmlFor="taskObservation" style={styles.modalLabel}>Observação</label>
                        <textarea
                            id="taskObservation"
                            value={observation}
                            onChange={(e) => setObservation(e.target.value)}
                            style={{...styles.input, minHeight: '80px', resize: 'vertical'}}
                            placeholder="Adicione notas ou detalhes..."
                        />
                    </div>
                    {currentUser.role === 'admin' && (
                         <div style={styles.modalFormGroup}>
                            <label htmlFor="assignUser" style={styles.modalLabel}>Atribuir para</label>
                            <select
                                id="assignUser"
                                value={assignedTo}
                                onChange={(e) => setAssignedTo(e.target.value)}
                                style={styles.prioritySelect}
                            >
                                {users.map(user => (
                                    <option key={user.username} value={user.username}>{user.username}</option>
                                ))}
                            </select>
                        </div>
                    )}

                    <div style={styles.modalFooter}>
                        <button type="button" onClick={onClose} style={styles.modalButtonSecondary}>Cancelar</button>
                        <button type="submit" style={styles.button}>Salvar Tarefa</button>
                    </div>
                </form>
            </div>
        </div>
    );
};

const LoginComponent = ({ onLogin, onSwitchToRegister, error, successMessage }: { onLogin: (e: React.FormEvent, u: string, p: string) => void, onSwitchToRegister: () => void, error: string, successMessage: string }) => {
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');

    return (
        <div style={styles.authContainer}>
            <h1 style={styles.authHeader}>Login</h1>
            {successMessage && <p style={styles.authSuccess}>{successMessage}</p>}
            <form onSubmit={(e) => onLogin(e, username, password)} style={styles.authForm}>
                <div style={styles.authInputGroup}>
                    <label htmlFor="username" style={styles.authLabel}>Usuário</label>
                    <input type="text" id="username" value={username} onChange={(e) => setUsername(e.target.value)} style={styles.authInput} placeholder="user ou admin" required />
                </div>
                <div style={styles.authInputGroup}>
                    <label htmlFor="password" style={styles.authLabel}>Senha</label>
                    <input type="password" id="password" value={password} onChange={(e) => setPassword(e.target.value)} style={styles.authInput} placeholder="password" required />
                </div>
                {error && <p style={styles.authError}>{error}</p>}
                <button type="submit" style={styles.authButton}>Entrar</button>
            </form>
            <p style={styles.authSwitchText}>
                Não tem uma conta? <span onClick={onSwitchToRegister} style={styles.authSwitchLink}>Cadastre-se</span>
            </p>
        </div>
    );
};

const RegisterComponent = ({ onRegister, onSwitchToLogin }: { onRegister: (u: string, p: string) => string | null, onSwitchToLogin: () => void }) => {
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [error, setError] = useState('');

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (password !== confirmPassword) {
            setError('As senhas não coincidem.');
            return;
        }
        const registrationError = onRegister(username, password);
        if (registrationError) {
            setError(registrationError);
        } else {
            setError('');
        }
    };

    return (
        <div style={styles.authContainer}>
            <h1 style={styles.authHeader}>Cadastro</h1>
            <form onSubmit={handleSubmit} style={styles.authForm}>
                <div style={styles.authInputGroup}>
                    <label htmlFor="reg-username" style={styles.authLabel}>Usuário</label>
                    <input type="text" id="reg-username" value={username} onChange={(e) => setUsername(e.target.value)} style={styles.authInput} required />
                </div>
                <div style={styles.authInputGroup}>
                    <label htmlFor="reg-password" style={styles.authLabel}>Senha</label>
                    <input type="password" id="reg-password" value={password} onChange={(e) => setPassword(e.target.value)} style={styles.authInput} required />
                </div>
                <div style={styles.authInputGroup}>
                    <label htmlFor="reg-confirm-password" style={styles.authLabel}>Confirmar Senha</label>
                    <input type="password" id="reg-confirm-password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} style={styles.authInput} required />
                </div>
                {error && <p style={styles.authError}>{error}</p>}
                <button type="submit" style={styles.authButton}>Cadastrar</button>
            </form>
            <p style={styles.authSwitchText}>
                Já tem uma conta? <span onClick={onSwitchToLogin} style={styles.authSwitchLink}>Faça o login</span>
            </p>
        </div>
    );
};


const App = () => {
    // Mock data for first time users
    const initialUsers: User[] = [
        { username: 'admin', password: 'password', role: 'admin' },
        { username: 'user', password: 'password', role: 'user' },
    ];

    const [users, setUsers] = useState<User[]>(() => {
        const savedUsers = localStorage.getItem('users');
        return savedUsers ? JSON.parse(savedUsers) : initialUsers;
    });
    const [tasks, setTasks] = useState<Task[]>(() => {
        const savedTasks = localStorage.getItem('tasks');
        return savedTasks ? JSON.parse(savedTasks) : [];
    });
    const [currentUser, setCurrentUser] = useState<User | null>(() => {
        const savedUser = localStorage.getItem('currentUser');
        return savedUser ? JSON.parse(savedUser) : null;
    });

    const [view, setView] = useState<'list' | 'calendar'>('list');
    const [showModal, setShowModal] = useState(false);
    const [editingTask, setEditingTask] = useState<Task | null>(null);
    
    // Auth State
    const [authView, setAuthView] = useState<'login' | 'register'>('login');
    const [authError, setAuthError] = useState('');
    const [registrationSuccess, setRegistrationSuccess] = useState('');
    
    // Notification State
    const [notificationPermission, setNotificationPermission] = useState('default');
    const reminderTimeouts = useRef<Map<number, number>>(new Map());

    // Admin filter state
    const [selectedUserFilter, setSelectedUserFilter] = useState<string | null>(null);

    // Sorting state
    const [sortConfig, setSortConfig] = useState<{ key: string; direction: 'ascending' | 'descending' }>({ key: 'date', direction: 'ascending' });

    useEffect(() => {
        localStorage.setItem('tasks', JSON.stringify(tasks));
    }, [tasks]);

    useEffect(() => {
        localStorage.setItem('users', JSON.stringify(users));
    }, [users]);

    useEffect(() => {
        if (currentUser) {
            localStorage.setItem('currentUser', JSON.stringify(currentUser));
        } else {
            localStorage.removeItem('currentUser');
        }
    }, [currentUser]);

    useEffect(() => {
        if ('Notification' in window) {
            setNotificationPermission(Notification.permission);
        }
    }, []);

    // Effect to schedule notifications
    useEffect(() => {
        const clearTimeouts = () => {
            reminderTimeouts.current.forEach(timeoutId => clearTimeout(timeoutId));
            reminderTimeouts.current.clear();
        };

        if (!currentUser || notificationPermission !== 'granted') {
            clearTimeouts();
            return;
        }

        clearTimeouts();

        tasks.forEach(task => {
            if (task.username === currentUser.username && !task.completed && task.reminder > 0) {
                const now = new Date();
                const dueDateTime = new Date(`${task.date}T${task.time}`);
                const reminderTime = new Date(dueDateTime.getTime() - task.reminder * 60 * 1000);
                const delay = reminderTime.getTime() - now.getTime();

                if (delay > 0) {
                    const timeoutId = window.setTimeout(() => {
                        new Notification('Lembrete de Tarefa', {
                            body: `Sua tarefa "${task.text}" começa às ${task.time}.`,
                        });
                        reminderTimeouts.current.delete(task.id);
                    }, delay);
                    reminderTimeouts.current.set(task.id, timeoutId);
                }
            }
        });

        return clearTimeouts;
    }, [tasks, currentUser, notificationPermission]);

    const handleRequestNotificationPermission = () => {
        if ('Notification' in window && Notification.permission === 'default') {
            Notification.requestPermission().then(permission => {
                setNotificationPermission(permission);
            });
        }
    };


    const handleLogin = (e: React.FormEvent, usernameInput: string, passwordInput: string) => {
        e.preventDefault();
        const user = users.find(u => u.username === usernameInput && u.password === passwordInput);
        if (user) {
            setCurrentUser(user);
            setAuthError('');
            setRegistrationSuccess('');
        } else {
            setAuthError('Usuário ou senha inválidos.');
        }
    };

    const handleRegister = (usernameInput: string, passwordInput: string): string | null => {
        if (users.some(u => u.username === usernameInput)) {
            return 'Este nome de usuário já existe.';
        }
        const newUser: User = { username: usernameInput, password: passwordInput, role: 'user' };
        setUsers(prevUsers => [...prevUsers, newUser]);
        setRegistrationSuccess('Cadastro realizado com sucesso! Faça o login.');
        setAuthView('login');
        return null;
    };

    const handleLogout = () => {
        setCurrentUser(null);
    };
    
    const handleOpenAddModal = () => {
        setEditingTask(null);
        setShowModal(true);
    };

    const handleOpenEditModal = (task: Task) => {
        setEditingTask(task);
        setShowModal(true);
    };

    const handleCloseModal = () => {
        setShowModal(false);
        setEditingTask(null);
    };

    const handleSaveTask = (taskData: Omit<Task, 'id' | 'subtasks' | 'assignedBy'>, idToUpdate?: number) => {
        if (!currentUser) return;
        
        if (idToUpdate) {
            setTasks(tasks.map(task => {
                if (task.id === idToUpdate) {
                    const assignedBy = (currentUser.role === 'admin' && taskData.username !== task.username && taskData.username !== currentUser.username)
                                    ? currentUser.username 
                                    : (taskData.username === currentUser.username ? undefined : task.assignedBy);

                    return { ...task, ...taskData, assignedBy: assignedBy };
                }
                return task;
            }));
        } else {
            const newTask: Task = {
                ...taskData,
                id: Date.now(),
                subtasks: [],
                assignedBy: currentUser.role === 'admin' && taskData.username !== currentUser.username 
                            ? currentUser.username 
                            : undefined,
            };
            setTasks(prevTasks => [...prevTasks, newTask]);
        }
        handleCloseModal();
    };


    const deleteTask = (id: number) => {
        setTasks(tasks.filter(task => task.id !== id));
    };

    const toggleTask = (id: number) => {
        setTasks(tasks.map(task => 
            task.id === id ? { ...task, completed: !task.completed } : task
        ));
    };

    const addSubtask = (taskId: number, text: string) => {
        const newSubtask: Subtask = { id: Date.now(), text, completed: false };
        setTasks(tasks.map(task => 
            task.id === taskId ? { ...task, subtasks: [...task.subtasks, newSubtask] } : task
        ));
    };

    const toggleSubtask = (taskId: number, subtaskId: number) => {
        setTasks(tasks.map(task => 
            task.id === taskId 
                ? { ...task, subtasks: task.subtasks.map(sub => 
                      sub.id === subtaskId ? { ...sub, completed: !sub.completed } : sub
                  )} 
                : task
        ));
    };
    
    const deleteSubtask = (taskId: number, subtaskId: number) => {
        setTasks(tasks.map(task => 
            task.id === taskId 
                ? { ...task, subtasks: task.subtasks.filter(sub => sub.id !== subtaskId) } 
                : task
        ));
    };

    const handleSetUserFilter = (username: string) => {
        setSelectedUserFilter(username);
        setView('list'); // Switch to list view when filtering
    };

    const handleClearUserFilter = () => {
        setSelectedUserFilter(null);
    };
    
    const handleSortRequest = (key: string) => {
        let direction: 'ascending' | 'descending' = 'ascending';
        if (sortConfig.key === key && sortConfig.direction === 'ascending') {
            direction = 'descending';
        }
        setSortConfig({ key, direction });
    };

    const visibleTasks = useMemo(() => {
        if (!currentUser) return [];

        let filteredTasks: Task[];
        if (currentUser.role === 'admin') {
            if (selectedUserFilter) {
                filteredTasks = tasks.filter(task => task.username === selectedUserFilter);
            } else {
                filteredTasks = [...tasks];
            }
        } else {
            filteredTasks = tasks.filter(task => task.username === currentUser.username);
        }

        const priorityValues = { 'High': 3, 'Medium': 2, 'Low': 1 };
        const sortedTasks = [...filteredTasks].sort((a, b) => {
            let comparison = 0;
            switch (sortConfig.key) {
                case 'priority':
                    comparison = priorityValues[a.priority] - priorityValues[b.priority];
                    break;
                case 'completed':
                    comparison = (a.completed ? 1 : 0) - (b.completed ? 1 : 0);
                    break;
                case 'date':
                default:
                    const dateA = new Date(`${a.date}T${a.time}`).getTime();
                    const dateB = new Date(`${b.date}T${b.time}`).getTime();
                    comparison = dateA - dateB;
                    break;
            }
            // For priority, higher value should come first in descending
            if (sortConfig.key === 'priority') {
               return sortConfig.direction === 'ascending' ? -comparison : comparison;
            }
            return sortConfig.direction === 'ascending' ? comparison : -comparison;
        });

        return sortedTasks;
    }, [tasks, currentUser, selectedUserFilter, sortConfig]);


    if (!currentUser) {
       return authView === 'login' ? (
            <LoginComponent 
                onLogin={handleLogin} 
                onSwitchToRegister={() => { setAuthView('register'); setAuthError(''); }}
                error={authError}
                successMessage={registrationSuccess}
            />
        ) : (
            <RegisterComponent 
                onRegister={handleRegister}
                onSwitchToLogin={() => { setAuthView('login'); setAuthError(''); }}
            />
        );
    }
    
    const completedTasksCount = visibleTasks.filter(t => t.completed).length;
    const pendingTasksCount = visibleTasks.length - completedTasksCount;
    const totalPending = tasks.filter(t => !t.completed).length;
    const totalCompleted = tasks.length - totalPending;

    const SorterButton = ({ sortKey, label }: { sortKey: string, label: string }) => {
        const isActive = sortConfig.key === sortKey;
        const directionIcon = sortConfig.direction === 'ascending' ? '↑' : '↓';
        return (
            <button
                style={isActive ? { ...styles.sortButton, ...styles.sortButtonActive } : styles.sortButton}
                onClick={() => handleSortRequest(sortKey)}
                aria-label={`Ordenar por ${label} em ordem ${isActive && sortConfig.direction === 'descending' ? 'ascendente' : 'descendente'}`}
            >
                {label} {isActive && <span>{directionIcon}</span>}
            </button>
        );
    };

    return (
        <div style={styles.container}>
            <h1 style={styles.header}>Agenda de Tarefas</h1>
            
            <div style={styles.infoSection}>
                <div style={{ flexGrow: 1 }}>
                    <div style={styles.summary}>
                        Olá, <strong>{currentUser.username}</strong>!
                        {currentUser.role === 'admin' ? 
                         <span> Existem <strong>{totalPending}</strong> tarefas pendentes e <strong>{totalCompleted}</strong> concluídas no sistema.</span> :
                         <span> Você tem <strong>{pendingTasksCount}</strong> tarefa(s) pendente(s) e <strong>{completedTasksCount}</strong> concluída(s).</span>
                        }
                    </div>
                     <div style={styles.notificationControl}>
                        {'Notification' in window && notificationPermission === 'default' && (
                            <button onClick={handleRequestNotificationPermission} style={styles.notificationButton} title="Permitir notificações para receber lembretes de tarefas.">
                                 <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" fill="currentColor" viewBox="0 0 16 16" style={{ verticalAlign: 'middle' }}>
                                    <path d="M8 16a2 2 0 0 0 2-2H6a2 2 0 0 0 2 2zM8 1.918l-.797.161A4.002 4.002 0 0 0 4 6c0 .628-.134 2.197-.459 3.742-.16.767-.376 1.566-.663 2.258h10.244c-.287-.692-.502-1.49-.663-2.258C12.134 8.197 12 6.628 12 6a4.002 4.002 0 0 0-3.203-3.92L8 1.917zM14.22 12c.223.447.481.801.78 1H1c.299-.199.557-.553.78-1C2.68 10.2 3 6.88 3 6c0-2.42 1.72-4.44 4.005-4.901a1 1 0 1 1 1.99 0A5.002 5.002 0 0 1 13 6c0 .88.32 4.2 1.22 6z"/>
                                 </svg>
                                Ativar Lembretes
                            </button>
                        )}
                        {'Notification' in window && notificationPermission === 'denied' && (
                            <span style={styles.notificationStatusText}>Notificações bloqueadas pelo navegador.</span>
                        )}
                    </div>
                </div>
                 <button onClick={handleLogout} style={styles.logoutButton}>Sair</button>
            </div>
            
            {currentUser.role === 'admin' && selectedUserFilter && (
                <div style={styles.filterStatus}>
                    <span>Exibindo tarefas para: <strong>{selectedUserFilter}</strong></span>
                    <button onClick={handleClearUserFilter} style={styles.clearFilterButton}>Limpar Filtro</button>
                </div>
            )}

            <button style={styles.addTaskButton} onClick={handleOpenAddModal}>+ Adicionar Nova Tarefa</button>
            
            {visibleTasks.length > 0 && (
                <div style={styles.viewToggleContainer}>
                    <button 
                        style={view === 'list' ? {...styles.viewToggleButton, ...styles.viewToggleButtonActive} : styles.viewToggleButton}
                        onClick={() => setView('list')}>
                        Lista
                    </button>
                    <button 
                         style={view === 'calendar' ? {...styles.viewToggleButton, ...styles.viewToggleButtonActive} : styles.viewToggleButton}
                        onClick={() => setView('calendar')}>
                        Calendário
                    </button>
                </div>
            )}

            {view === 'list' && (
                <>
                    {visibleTasks.length > 0 && (
                        <div style={styles.sortControlsContainer}>
                            <span style={styles.sortLabel}>Ordenar por:</span>
                            <SorterButton sortKey="date" label="Data" />
                            <SorterButton sortKey="priority" label="Prioridade" />
                            <SorterButton sortKey="completed" label="Status" />
                        </div>
                    )}
                    <ul style={styles.taskList}>
                        {visibleTasks.length > 0 ? (
                            visibleTasks.map(task => (
                                <TaskItem 
                                    key={task.id} 
                                    task={task} 
                                    onToggle={toggleTask} 
                                    onDelete={deleteTask} 
                                    onEdit={handleOpenEditModal}
                                    currentUser={currentUser}
                                    onAddSubtask={addSubtask}
                                    onToggleSubtask={toggleSubtask}
                                    onDeleteSubtask={deleteSubtask}
                                    onSetUserFilter={handleSetUserFilter}
                                />
                            ))
                        ) : (
                            <p style={styles.noTasksMessage}>
                              {selectedUserFilter 
                                ? `Nenhuma tarefa encontrada para ${selectedUserFilter}.` 
                                : 'Nenhuma tarefa ainda. Adicione uma!'}
                            </p>
                        )}
                    </ul>
                </>
            )}
            
            {view === 'calendar' && (
                <CalendarView tasks={visibleTasks} onTaskClick={handleOpenEditModal} />
            )}
            
            {showModal && <TaskModal 
                onClose={handleCloseModal} 
                onSave={handleSaveTask} 
                task={editingTask} 
                currentUser={currentUser} 
                users={users} 
            />}
        </div>
    );
};

const container = document.getElementById('root');
if (container) {
    const root = createRoot(container);
    root.render(<App />);
}