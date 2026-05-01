import React, { useContext, useState } from 'react';
import { AppContext } from '../context/AppContext';
import { ArrowLeft } from 'lucide-react';
import DocCard from '../components/DocCard';
import { generateDoc } from '../services/docgen';
import { generateDocument, updateTask } from '../services/api';

const COMMON_FIELDS = {
    deceasedName: {
        id: 'deceasedName',
        label: 'Deceased / Account Holder Name',
        required: true,
        minLength: 2,
        error: 'Required'
    }
};

const DOCUMENT_CATALOG = [
    {
        type: 'account_closure',
        icon: '🏦',
        name: 'Bank Account Closure Request',
        meta: 'Deceased account claim / balance transfer / nominee follow-up',
        modalTitle: 'Bank Account Closure Details',
        taskNeedle: 'Account',
        fields: [
            COMMON_FIELDS.deceasedName,
            { id: 'accountNumber', label: 'Account Number', required: true, minLength: 6, error: 'Enter valid account number' },
            { id: 'IFSC', label: 'IFSC (optional)' },
            { id: 'bankName', label: 'Bank / Branch Name (optional)' }
        ]
    },
    {
        type: 'lic',
        icon: '🛡',
        name: 'LIC Insurance Claim',
        meta: 'Death claim / policy settlement / nominee support',
        modalTitle: 'LIC Claim Details',
        taskNeedle: 'LIC',
        fields: [
            COMMON_FIELDS.deceasedName,
            { id: 'policyNumber', label: 'Policy Number', required: true, minLength: 4, error: 'Required' }
        ]
    },
    {
        type: 'epf',
        icon: '📊',
        name: 'EPF / EPS Claim Cover Letter',
        meta: 'PF withdrawal / Form 10D / Form 20 / UAN-based claim',
        modalTitle: 'EPF / EPS Claim Details',
        taskNeedle: 'EPF',
        fields: [
            COMMON_FIELDS.deceasedName,
            { id: 'UAN', label: 'UAN Number', required: true, minLength: 6, error: 'Required' }
        ]
    },
    {
        type: 'pension',
        icon: '👵',
        name: 'Family Pension Claim Letter',
        meta: 'Government / EPS / pension office intimation',
        modalTitle: 'Family Pension Claim Details',
        taskNeedle: 'Pension',
        fields: [
            COMMON_FIELDS.deceasedName,
            { id: 'PPO', label: 'PPO / PRAN Number', required: true, minLength: 4, error: 'Required' },
            { id: 'pensionOffice', label: 'Pension Office / Treasury / Bank (optional)' }
        ]
    },
    {
        type: 'transmission',
        icon: '📈',
        name: 'Transmission Request Letter',
        meta: 'Demat / securities transmission',
        modalTitle: 'Demat Transmission Details',
        taskNeedle: 'Demat',
        fields: [
            COMMON_FIELDS.deceasedName,
            { id: 'dematAccountNo', label: 'Demat Account Number', required: true, minLength: 6, error: 'Enter valid demat account number' }
        ]
    },
    {
        type: 'property_mutation',
        icon: '🏠',
        name: 'Property Mutation Request',
        meta: 'Revenue / municipal name transfer after death',
        modalTitle: 'Property Mutation Details',
        taskNeedle: 'Property',
        fields: [
            COMMON_FIELDS.deceasedName,
            { id: 'propertyAddress', label: 'Property Address', required: true, minLength: 10, error: 'Required', control: 'textarea' },
            { id: 'municipalOffice', label: 'Revenue / Municipal Office (optional)' }
        ]
    },
    {
        type: 'utility_transfer',
        icon: '🔌',
        name: 'Utility Transfer / Closure Request',
        meta: 'Electricity / water / gas / telecom transfer or disconnection',
        modalTitle: 'Utility Transfer / Closure Details',
        taskNeedle: 'Utility',
        fields: [
            COMMON_FIELDS.deceasedName,
            { id: 'serviceType', label: 'Service Type', required: true, minLength: 3, error: 'Required' },
            { id: 'utilityProvider', label: 'Utility Provider', required: true, minLength: 2, error: 'Required' },
            { id: 'consumerNumber', label: 'Consumer / Connection Number', required: true, minLength: 4, error: 'Required' }
        ]
    },
    {
        type: 'loan_settlement',
        icon: '🧾',
        name: 'Loan Settlement / No-Dues Request',
        meta: 'Outstanding statement / insurance check / closure request',
        modalTitle: 'Loan Settlement Details',
        taskNeedle: 'Loan',
        fields: [
            COMMON_FIELDS.deceasedName,
            { id: 'lenderName', label: 'Bank / Lender Name', required: true, minLength: 2, error: 'Required' },
            { id: 'loanAccountNumber', label: 'Loan Account Number', required: true, minLength: 4, error: 'Required' },
            { id: 'loanType', label: 'Loan Type (optional)' }
        ]
    },
    {
        type: 'digital_closure',
        icon: '💻',
        name: 'Digital Account Closure Request',
        meta: 'Email / social / wallet / platform closure or memorialisation',
        modalTitle: 'Digital Account Closure Details',
        taskNeedle: 'Digital',
        fields: [
            COMMON_FIELDS.deceasedName,
            { id: 'platformName', label: 'Platform Name', required: true, minLength: 2, error: 'Required' },
            { id: 'accountIdentifier', label: 'Email / Username / Account ID', required: true, minLength: 3, error: 'Required' }
        ]
    }
];

const getDocumentConfig = (type) => DOCUMENT_CATALOG.find(doc => doc.type === type);

const renderPreview = (type, data) => {
    const {
        userName,
        relationship,
        deceasedName,
        accountNumber,
        dematAccountNo,
        policyNumber,
        UAN,
        IFSC,
        bankName,
        PPO,
        pensionOffice,
        propertyAddress,
        municipalOffice,
        serviceType,
        utilityProvider,
        consumerNumber,
        lenderName,
        loanAccountNumber,
        loanType,
        platformName,
        accountIdentifier
    } = data;

    if (type === 'transmission') {
        return (
            <div>
                <div><strong>Demat Transmission Request</strong></div>
                <div style={{ marginTop: 8 }}>To, The Depository Participant / Broker</div>
                <div style={{ marginTop: 8 }}>Date: {new Date().toLocaleDateString('en-IN')}</div>
                <div style={{ marginTop: 8 }}>Subject: Transmission of securities on account of death of the holder</div>
                <div style={{ marginTop: 8 }}>I, {userName}, am the {relationship} of the deceased {deceasedName || '[Deceased Name]'}, holding Demat Account No: {dematAccountNo || '[Demat Account No]'}.</div>
            </div>
        );
    }

    if (type === 'lic') {
        return (
            <div>
                <div><strong>LIC Policy Death Claim</strong></div>
                <div style={{ marginTop: 8 }}>Policy Number: {policyNumber || '[Policy Number]'}</div>
                <div style={{ marginTop: 8 }}>I, {userName}, am the {relationship} of the policyholder late {deceasedName || '[Deceased Name]'}. Please process the death claim.</div>
            </div>
        );
    }

    if (type === 'epf') {
        return (
            <div>
                <div><strong>EPF / EPS Claim Cover Letter</strong></div>
                <div style={{ marginTop: 8 }}>UAN: {UAN || '[UAN]'}</div>
                <div style={{ marginTop: 8 }}>I, {userName}, am submitting this as the {relationship} of late {deceasedName || '[Deceased Name]'} for PF withdrawal and pension processing.</div>
            </div>
        );
    }

    if (type === 'account_closure' || type === 'sbi') {
        return (
            <div>
                <div><strong>Bank Account Closure Request</strong></div>
                <div style={{ marginTop: 8 }}>Account Number: {accountNumber || '[Account Number]'}</div>
                <div style={{ marginTop: 8 }}>IFSC: {IFSC || '[IFSC]'}</div>
                <div style={{ marginTop: 8 }}>Bank: {bankName || '[Bank Name]'}</div>
                <div style={{ marginTop: 8 }}>I, {userName}, request closure and settlement of the deceased account held by late {deceasedName || '[Deceased Name]'}.</div>
            </div>
        );
    }

    if (type === 'pension') {
        return (
            <div>
                <div><strong>Family Pension Claim Letter</strong></div>
                <div style={{ marginTop: 8 }}>PPO / PRAN: {PPO || '[PPO / PRAN]'}</div>
                <div style={{ marginTop: 8 }}>Office: {pensionOffice || '[Pension Office / Treasury / Bank]'}</div>
                <div style={{ marginTop: 8 }}>I, {userName}, request commencement of family pension as the {relationship} of late {deceasedName || '[Deceased Name]'}.</div>
            </div>
        );
    }

    if (type === 'property_mutation') {
        return (
            <div>
                <div><strong>Property Mutation Request</strong></div>
                <div style={{ marginTop: 8 }}>Office: {municipalOffice || '[Revenue / Municipal Office]'}</div>
                <div style={{ marginTop: 8 }}>Property: {propertyAddress || '[Property Address]'}</div>
                <div style={{ marginTop: 8 }}>I, {userName}, request mutation of the property records after the death of {deceasedName || '[Deceased Name]'}.</div>
            </div>
        );
    }

    if (type === 'utility_transfer') {
        return (
            <div>
                <div><strong>Utility Transfer / Closure Request</strong></div>
                <div style={{ marginTop: 8 }}>Provider: {utilityProvider || '[Utility Provider]'}</div>
                <div style={{ marginTop: 8 }}>Service: {serviceType || '[Service Type]'}</div>
                <div style={{ marginTop: 8 }}>Consumer Number: {consumerNumber || '[Consumer Number]'}</div>
                <div style={{ marginTop: 8 }}>I, {userName}, request transfer or closure of this utility connection after the death of {deceasedName || '[Deceased Name]'}.</div>
            </div>
        );
    }

    if (type === 'loan_settlement') {
        return (
            <div>
                <div><strong>Loan Settlement / No-Dues Request</strong></div>
                <div style={{ marginTop: 8 }}>Lender: {lenderName || '[Bank / Lender]'}</div>
                <div style={{ marginTop: 8 }}>Loan Account: {loanAccountNumber || '[Loan Account Number]'}</div>
                <div style={{ marginTop: 8 }}>Loan Type: {loanType || '[Loan Type]'}</div>
                <div style={{ marginTop: 8 }}>I, {userName}, request the settlement process and outstanding statement for the deceased loan of {deceasedName || '[Deceased Name]'}.</div>
            </div>
        );
    }

    if (type === 'digital_closure') {
        return (
            <div>
                <div><strong>Digital Account Closure Request</strong></div>
                <div style={{ marginTop: 8 }}>Platform: {platformName || '[Platform Name]'}</div>
                <div style={{ marginTop: 8 }}>Account ID: {accountIdentifier || '[Email / Username / ID]'}</div>
                <div style={{ marginTop: 8 }}>I, {userName}, request closure or memorialisation of the deceased account of {deceasedName || '[Deceased Name]'}.</div>
            </div>
        );
    }

    return <div>Preview not available for this document type.</div>;
};

const Documents = () => {
    const { navigate, userName, relationship, state: userState, tasks, setTasks, userId, docFields, setDocFields } = useContext(AppContext);

    const [modalOpen, setModalOpen] = useState(false);
    const [selectedType, setSelectedType] = useState(null);
    const [fields, setFields] = useState({});
    const [showPreview, setShowPreview] = useState(false);
    const [errors, setErrors] = useState({});

    const selectedDoc = getDocumentConfig(selectedType);

    const openModal = (type) => {
        const docConfig = getDocumentConfig(type);
        const savedFields = docFields[type] || {};

        setSelectedType(type);
        setFields(
            (docConfig?.fields || []).reduce((acc, field) => {
                acc[field.id] = savedFields[field.id] || '';
                return acc;
            }, {})
        );
        setErrors({});
        setShowPreview(false);
        setModalOpen(true);
    };

    const closeModal = () => {
        setModalOpen(false);
        setSelectedType(null);
        setFields({});
        setErrors({});
        setShowPreview(false);
    };

    const handleSubmit = async () => {
        if (!selectedDoc) return;

        const errs = {};
        selectedDoc.fields.forEach(field => {
            const value = (fields[field.id] || '').trim();
            if (field.required && value.length < (field.minLength || 1)) {
                errs[field.id] = field.error || 'Required';
            }
        });

        setErrors(errs);
        if (Object.keys(errs).length > 0) return;

        const payload = { userName, relationship, state: userState || 'Maharashtra', ...fields };
        setDocFields(prev => ({ ...prev, [selectedType]: fields }));

        try {
            const resp = await generateDocument(selectedType, payload);
            const url = window.URL.createObjectURL(new Blob([resp.data]));
            const a = document.createElement('a');
            a.href = url;
            a.download = `${selectedType.toUpperCase()}_Sahara.docx`;
            document.body.appendChild(a);
            a.click();
            a.remove();
            window.URL.revokeObjectURL(url);
        } catch (err) {
            try {
                await generateDoc(selectedType, payload);
            } catch (fallbackErr) {
                console.error('Document generation failed', fallbackErr);
            }
        }

        try {
            if (userId && selectedDoc.taskNeedle) {
                const idx = tasks.findIndex(task =>
                    (task.name && task.name.includes(selectedDoc.taskNeedle)) ||
                    (task.category && task.category === selectedType)
                );
                if (idx >= 0) {
                    const res = await updateTask(userId, idx, { status: 'done' });
                    if (res && res.data) setTasks(res.data);
                }
            }
        } catch (err) {
            console.error('Failed to update task status', err);
        }

        closeModal();
    };

    return (
        <div style={{
            flex: 1, backgroundColor: 'var(--warm-white)',
            display: 'flex', flexDirection: 'column',
            paddingTop: 'var(--sat)', overflow: 'hidden',
            animation: 'slideUp 0.3s cubic-bezier(0.22, 1, 0.36, 1)'
        }}>

            <div style={{ padding: '16px 20px', display: 'flex', alignItems: 'center' }}>
                <button
                    onClick={() => navigate('dashboard')}
                    style={{
                        width: '40px', height: '40px',
                        backgroundColor: 'var(--cream)', borderRadius: '12px',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        border: '1px solid var(--border)'
                    }}
                >
                    <ArrowLeft size={20} color="var(--deep-teal)" />
                </button>
            </div>

            <div className="scroll-container" style={{ flex: 1, padding: '0 20px 100px' }}>
                <h1 style={{ fontSize: '36px', color: 'var(--deep-teal)', marginBottom: '8px' }}>
                    Documents
                </h1>
                <p style={{ color: 'var(--text-light)', fontSize: '15px', marginBottom: '32px' }}>
                    Ready-to-print letters and forms based on the processes covered in Sahara
                </p>

                {DOCUMENT_CATALOG.map(doc => (
                    <DocCard
                        key={doc.type}
                        icon={doc.icon}
                        name={doc.name}
                        meta={doc.meta}
                        onDownload={() => openModal(doc.type)}
                    />
                ))}

                {modalOpen && selectedDoc && (
                    <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 50 }}>
                        <div style={{ width: '560px', background: '#fff', borderRadius: '12px', padding: '20px', boxShadow: 'var(--shadow-lg)' }}>
                            <h3 style={{ marginTop: 0 }}>{selectedDoc.modalTitle}</h3>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                                {selectedDoc.fields.map(field => (
                                    <React.Fragment key={field.id}>
                                        <label style={{ fontSize: 13 }}>{field.label}</label>
                                        {field.control === 'textarea' ? (
                                            <textarea
                                                value={fields[field.id] || ''}
                                                onChange={e => setFields(prev => ({ ...prev, [field.id]: e.target.value }))}
                                                style={{ padding: '8px', borderRadius: '8px', border: '1px solid var(--border)', minHeight: '84px', resize: 'vertical' }}
                                            />
                                        ) : (
                                            <input
                                                value={fields[field.id] || ''}
                                                onChange={e => setFields(prev => ({ ...prev, [field.id]: e.target.value }))}
                                                style={{ padding: '8px', borderRadius: '8px', border: '1px solid var(--border)' }}
                                            />
                                        )}
                                        {errors[field.id] && <div style={{ color: 'crimson', fontSize: 12 }}>{errors[field.id]}</div>}
                                    </React.Fragment>
                                ))}

                                <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px', marginTop: '12px', alignItems: 'center' }}>
                                    <div style={{ display: 'flex', gap: '8px' }}>
                                        <button onClick={closeModal} style={{ padding: '10px 14px', borderRadius: '10px', border: '1px solid var(--border)', background: 'transparent' }}>Cancel</button>
                                        <button onClick={() => setShowPreview(prev => !prev)} style={{ padding: '10px 14px', borderRadius: '10px', border: '1px solid var(--border)', background: '#fff' }}>{showPreview ? 'Hide Preview' : 'Preview'}</button>
                                    </div>
                                    <div>
                                        <button onClick={handleSubmit} style={{ padding: '10px 14px', borderRadius: '10px', background: 'var(--deep-teal)', color: '#fff' }}>Download</button>
                                    </div>
                                </div>

                                {showPreview && (
                                    <div style={{ marginTop: 12, borderTop: '1px solid var(--border)', paddingTop: 12 }}>
                                        <h4 style={{ margin: '6px 0' }}>Preview</h4>
                                        <div style={{ fontSize: 14, color: 'var(--text-dark)', lineHeight: 1.6 }}>
                                            {renderPreview(selectedType, { userName, relationship, state: userState || 'Maharashtra', ...fields })}
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                )}

                <div style={{
                    backgroundColor: 'var(--cream)',
                    borderRadius: '20px',
                    padding: '24px',
                    marginTop: '32px',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    textAlign: 'center'
                }}>
                    <div style={{ fontSize: '32px', marginBottom: '12px' }}>✨</div>
                    <h3 style={{ fontSize: '18px', fontWeight: 600, color: 'var(--text-dark)', marginBottom: '6px' }}>
                        Need another document?
                    </h3>
                    <p style={{ fontSize: '14px', color: 'var(--text-light)', marginBottom: '20px' }}>
                        Tell the assistant what you need
                    </p>
                    <button
                        onClick={() => navigate('chat')}
                        style={{
                            backgroundColor: 'var(--deep-teal)',
                            color: '#fff',
                            fontWeight: 600,
                            padding: '12px 24px',
                            borderRadius: '12px',
                            fontSize: '15px'
                        }}
                    >
                        Ask Assistant
                    </button>
                </div>
            </div>
        </div>
    );
};

export default Documents;
