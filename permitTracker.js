import { LightningElement, wire, track } from 'lwc';
import getUserApplications from '@salesforce/apex/PermitController.getUserApplications';
import createGrievance from '@salesforce/apex/PermitController.createGrievance';
import { getRecord, getFieldValue } from 'lightning/uiRecordApi';
import STATUS_FIELD from '@salesforce/schema/BusinessLicenseApplication.Status';
import Toast from 'lightning/toast';
// Define the columns for the List View
const COLUMNS = [
    { label: 'Application ID', fieldName: 'Name' },
    { label: 'License Type', fieldName: 'LicenseTypeName' },
    { label: 'Status', fieldName: 'Status' },
    { label: 'Applied Date', fieldName: 'AppliedDate', type: 'date' },
    {
        type: 'button',
        typeAttributes: {
            label: 'Track Status',
            name: 'track',
            variant: 'brand-outline',
            iconName: 'utility:graph'
        }
    }
];

export default class PermitTracker extends LightningElement {
    // List View Data
    @track applications = [];
    columns = COLUMNS;

    // Tracker View State
    @track showTracker = false;
    @track selectedPermitId;
    @track currentStatus;
    @track isRejected = false;
     @track showGrievanceModal = false;
    @track grievanceComments = '';
    @track isSaving = false;
    handleGrievance() {
        this.showGrievanceModal = true;
    }

    closeModal() {
        this.showGrievanceModal = false;
        this.grievanceComments = '';
    }

    handleCommentChange(event) {
        this.grievanceComments = event.target.value;
    }

    submitGrievance() {
        if (!this.grievanceComments) {
            this.dispatchEvent(new ShowToastEvent({ title: 'Error', message: 'Please provide comments', variant: 'error' }));
            return;
        }

        this.isSaving = true;
        createGrievance({ 
            applicationId: this.selectedPermitId, 
            comments: this.grievanceComments 
        })
        .then(() => {
            console.log('hello');
            this.closeModal();
            Toast.show({
    label: 'Success',
    message: 'Grievance submitted successfully',
    variant: 'success',
    mode: 'dismissable'
}, this);
            // this.closeModal();
        })
        .catch(error => {
            console.error(error);
            this.isSaving = false;
        });
    }


    // 1. Fetch the List of Applications
    @wire(getUserApplications)
    wiredApps({ error, data }) {
        if (data) {
            data = data.map(row => {
                return {
                    ...row,
                    LicenseTypeName: row.LicenseType ? row.LicenseType.Name : ''
                };
            });
            this.applications = data;

        } else if (error) {
            console.error('Error fetching apps:', error);
        }
    }

    // 2. Fetch Status for the SELECTED Permit (Reactive Wire)
    // This only runs when 'selectedPermitId' has a value
    @wire(getRecord, { recordId: '$selectedPermitId', fields: [STATUS_FIELD] })
    wiredPermit({ error, data }) {
        if (data) {
            this.currentStatus = getFieldValue(data, STATUS_FIELD);
            this.isRejected = (this.currentStatus === 'Application Rejected'); // Adjust 'Rejected' to your specific picklist value
        } else if (error) {
            console.error('Error loading permit details', error);
        }
    }

    // --- Event Handlers ---

    handleRowAction(event) {
        const actionName = event.detail.action.name;
        const row = event.detail.row;

        if (actionName === 'track') {
            this.selectedPermitId = row.Id; // This triggers the second @wire
            this.showTracker = true;        // Switches the view
        }
    }

    handleBack() {
        this.showTracker = false;
        this.selectedPermitId = null;   // Clear selection
        this.isRejected = false;
    }

  
}