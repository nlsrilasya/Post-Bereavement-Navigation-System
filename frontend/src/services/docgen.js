import { Document, Paragraph, TextRun, HeadingLevel, Packer } from 'docx';

const buildDocumentContent = (type, data = {}) => {
    const {
        userName,
        relationship,
        state,
        deceasedName,
        accountNumber,
        branchName,
        policyNumber,
        UAN,
        dematAccountNo,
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

    const date = new Date().toLocaleDateString('en-IN', { year: 'numeric', month: 'long', day: 'numeric' });
    const signerName = userName || '[Your Name]';
    const signerRelationship = relationship || '[relationship]';
    const deceased = deceasedName || '[Deceased Name]';

    let title = 'Claim Letter';
    let lines = [];

    if (type === 'sbi' || type === 'account_closure') {
        title = 'Bank Account Closure Request';
        lines = [
            'To,',
            'The Branch Manager,',
            branchName || bankName || '[Bank Name & Branch Address]',
            '',
            `Date: ${date}`,
            '',
            'Subject: Request for closure of deceased bank account and settlement of balance',
            '',
            'Respected Sir / Madam,',
            '',
            `I, ${signerName}, am the ${signerRelationship} of the late ${deceased}. I request closure and settlement of account number ${accountNumber || '[Account Number]'} held in the name of the deceased.`,
            '',
            'Please let me know the nominee / legal heir formalities and transfer the eligible balance after verification.',
            '',
            'Enclosures:',
            '- Death Certificate (original + attested copies)',
            '- Proof of relationship',
            '- KYC of claimant',
            `- IFSC / Branch details: ${IFSC || '[IFSC CODE]'} / ${bankName || '[Bank Name]'}`,
            '',
            'Yours faithfully,',
            '',
            '(Signature)',
            signerName,
            `[Address in ${state || '[State]'}]`
        ];
    } else if (type === 'lic') {
        title = 'LIC Policy Death Claim';
        lines = [
            'To,',
            'The Branch Manager,',
            'Life Insurance Corporation of India,',
            branchName || '[Branch Name / Address]',
            '',
            `Date: ${date}`,
            '',
            `Subject: Death claim intimation for Policy Number ${policyNumber || '[Policy Number]'}`,
            '',
            'Respected Sir / Madam,',
            '',
            `I, ${signerName}, am the ${signerRelationship} of the policyholder late ${deceased}. I am writing to intimate the death claim for the above policy.`,
            '',
            'Please process the claim and inform me if any additional medical, nominee, or NEFT documents are required.',
            '',
            'Enclosures:',
            '- Death Certificate',
            '- Original policy bond / policy details',
            '- Claimant KYC and bank mandate',
            '',
            'Yours faithfully,',
            '',
            '(Signature)',
            signerName
        ];
    } else if (type === 'epf') {
        title = 'EPF / EPS Claim Cover Letter';
        lines = [
            'To,',
            'The Regional PF Commissioner,',
            'Employees\' Provident Fund Organisation,',
            '[Regional Office Address]',
            '',
            `Date: ${date}`,
            '',
            'Subject: Submission of EPF / EPS death claim documents',
            '',
            'Respected Sir / Madam,',
            '',
            `I, ${signerName}, am the ${signerRelationship} of late ${deceased} (UAN: ${UAN || '[UAN Number]'}). I am submitting the required documents for PF withdrawal and pension processing.`,
            '',
            'Please process Form 20 / Form 10D and advise if any employer attestation or additional proof is needed.',
            '',
            'Yours faithfully,',
            '',
            '(Signature)',
            signerName
        ];
    } else if (type === 'pension') {
        title = 'Family Pension Claim Letter';
        lines = [
            'To,',
            pensionOffice || '[Pension Office / Treasury / Bank Branch]',
            '',
            `Date: ${date}`,
            '',
            `Subject: Request for commencement of family pension against PPO / PRAN ${PPO || '[PPO / PRAN]'}`,
            '',
            'Respected Sir / Madam,',
            '',
            `I, ${signerName}, am the ${signerRelationship} of late ${deceased}. I request commencement of family pension and release of any eligible arrears.`,
            '',
            'Please process the family pension claim and inform me of any pending formalities at the earliest.',
            '',
            'Enclosures:',
            '- Death Certificate',
            '- PPO / PRAN details',
            '- Claimant KYC and bank details',
            '',
            'Yours faithfully,',
            '',
            '(Signature)',
            signerName
        ];
    } else if (type === 'transmission') {
        title = 'Demat Transmission Request';
        lines = [
            'To,',
            'The Depository Participant / Broker,',
            '[DP Name & Address]',
            '',
            `Date: ${date}`,
            '',
            'Subject: Transmission of securities on account of death of the holder',
            '',
            'Respected Sir / Madam,',
            '',
            `I, ${signerName}, am the ${signerRelationship} of the deceased ${deceased}, holding Demat Account No ${dematAccountNo || '[Demat Account No]'}. I request transmission of the securities in accordance with the applicable transmission procedure.`,
            '',
            'Please confirm the list of documents and next steps for completing this transmission.',
            '',
            'Yours faithfully,',
            '',
            '(Signature)',
            signerName
        ];
    } else if (type === 'property_mutation') {
        title = 'Property Mutation Request';
        lines = [
            'To,',
            municipalOffice || '[Revenue / Municipal Office]',
            '',
            `Date: ${date}`,
            '',
            'Subject: Application for mutation / transfer of property records after death',
            '',
            'Respected Sir / Madam,',
            '',
            `I, ${signerName}, am the ${signerRelationship} of late ${deceased}. I request mutation of the property records for the property situated at ${propertyAddress || '[Property Address]'}.`,
            '',
            'Please advise the applicable mutation formalities and update the records after verification of the enclosed documents.',
            '',
            'Enclosures:',
            '- Death Certificate',
            '- Property title documents',
            '- Legal heir / succession papers, if applicable',
            '',
            'Yours faithfully,',
            '',
            '(Signature)',
            signerName
        ];
    } else if (type === 'utility_transfer') {
        title = 'Utility Transfer / Closure Request';
        lines = [
            'To,',
            utilityProvider || '[Utility Provider / Office]',
            '',
            `Date: ${date}`,
            '',
            `Subject: Request for transfer / closure of ${serviceType || '[Service Type]'} connection`,
            '',
            'Respected Sir / Madam,',
            '',
            `I, ${signerName}, am the ${signerRelationship} of late ${deceased}. I request transfer or closure of the ${serviceType || '[Service Type]'} connection bearing consumer number ${consumerNumber || '[Consumer Number]'}.`,
            '',
            'Please update the account, inform me of any outstanding dues, and confirm the next steps required.',
            '',
            'Yours faithfully,',
            '',
            '(Signature)',
            signerName
        ];
    } else if (type === 'loan_settlement') {
        title = 'Loan Settlement / No-Dues Request';
        lines = [
            'To,',
            lenderName || '[Bank / Lender Name]',
            '',
            `Date: ${date}`,
            '',
            `Subject: Request for outstanding statement and settlement of ${loanType || 'loan'} account`,
            '',
            'Respected Sir / Madam,',
            '',
            `I, ${signerName}, am the ${signerRelationship} of late ${deceased}. I write regarding loan account number ${loanAccountNumber || '[Loan Account Number]'}.`,
            '',
            'Please share the outstanding balance, insurance position, settlement process, and requirements for issuance of a No Dues Certificate.',
            '',
            'Yours faithfully,',
            '',
            '(Signature)',
            signerName
        ];
    } else if (type === 'digital_closure') {
        title = 'Digital Account Closure Request';
        lines = [
            'To,',
            `${platformName || '[Platform Name]'} Support Team`,
            '',
            `Date: ${date}`,
            '',
            `Subject: Request for closure / memorialisation of deceased account ${accountIdentifier || '[Account ID]'}`,
            '',
            'Respected Sir / Madam,',
            '',
            `I, ${signerName}, am the ${signerRelationship} of late ${deceased}. I request closure or memorialisation of the above account held on your platform.`,
            '',
            'Please inform me of the verification steps, required documents, and the expected processing timeline.',
            '',
            'Yours faithfully,',
            '',
            '(Signature)',
            signerName
        ];
    } else {
        lines = [`Generic letter for ${signerName} (${signerRelationship} from ${state || '[State]'})`];
    }

    return { title, lines };
};

export const generateDoc = async (type, data = {}) => {
    const { title, lines } = buildDocumentContent(type, data);

    const doc = new Document({
        sections: [
            {
                properties: {},
                children: [
                    new Paragraph({
                        text: title,
                        heading: HeadingLevel.HEADING_1,
                        style: 'Title'
                    }),
                    new Paragraph({
                        children: [
                            new TextRun({ text: 'Generated by Sahara · Replace all [ ] before printing', italics: true, color: '8A9E9E', size: 18 })
                        ],
                        spacing: { after: 200 }
                    }),
                    ...lines.map(line => {
                        if (line === '') return new Paragraph({ text: '', spacing: { after: 160 } });
                        return new Paragraph({
                            children: [new TextRun({ text: line, font: 'Calibri', size: 22 })],
                            spacing: { after: 60 }
                        });
                    })
                ]
            }
        ]
    });

    const blob = await Packer.toBlob(doc);
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${type.toUpperCase()}_Claim_Letter_Sahara.docx`;
    a.click();
    URL.revokeObjectURL(url);
};
