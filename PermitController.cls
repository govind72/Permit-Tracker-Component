public with sharing class PermitController {
    
    @AuraEnabled(cacheable=true)
    public static List<BusinessLicenseApplication> getUserApplications() {
        try {
            // Get User's Account ID
            Id userId = UserInfo.getUserId();
        User currentUser = [SELECT Email FROM User WHERE Id = :userId LIMIT 1];
        String userEmail = currentUser.Email;

        if (String.isBlank(userEmail)) {
            throw new AuraHandledException('User email not found.');
        }

        // 2. Fetch Contact and Account based on Email
        List<Contact> matchingContacts = [SELECT AccountId 
                                          FROM Contact 
                                          WHERE Email = :userEmail 
                                          LIMIT 1];

        if (matchingContacts.isEmpty() || matchingContacts[0].AccountId == null) {
            throw new AuraHandledException('No associated Account found for this user.');
        }
        Id userAccountId = matchingContacts[0].AccountId;

            // Id userAccountId = currentUser.Contact.AccountId;
        //    System.debug(userAccountId);
            // Fetch all applications for this Account
            // We fetch the Status, Name, and License Type
              System.debug([SELECT Id, Name, Status, LicenseType.Name,AmountPaid, AppliedDate 
                    FROM BusinessLicenseApplication 
                    WHERE AccountId = :userAccountId 
                    ORDER BY AppliedDate DESC]);
             return [SELECT Id, Name, Status, AmountPaid, AppliedDate, 
                           LicenseType.Name 
                    FROM BusinessLicenseApplication 
                    WHERE AccountId = :userAccountId 
                    ORDER BY AppliedDate DESC];
                    
        } catch (Exception e) {
            throw new AuraHandledException('Error fetching applications: ' + e.getMessage());
        }
    }
    @AuraEnabled
public static void createGrievance(Id applicationId, String comments) {
    try {
       
 // 1. Get User's Account ID
        Id userId = UserInfo.getUserId();
        User currentUser = [SELECT Email FROM User WHERE Id = :userId LIMIT 1];
        String userEmail = currentUser.Email;

        if (String.isBlank(userEmail)) {
            throw new AuraHandledException('User email not found.');
        }
    List<Contact> matchingContacts = [SELECT AccountId 
                                          FROM Contact 
                                          WHERE Email = :userEmail 
                                          LIMIT 1];

        if (matchingContacts.isEmpty() || matchingContacts[0].AccountId == null) {
            throw new AuraHandledException('No associated Account found for this user.');
        }
        Id userAccountId = matchingContacts[0].AccountId;
        Case grievance = new Case();
        grievance.Subject = 'Appeal for Application Rejection';
        grievance.Description = comments;
        grievance.Origin = 'Web';
        grievance.Status = 'New';
        grievance.AccountId=userAccountId;
       
        
        insert grievance;
    } catch (Exception e) {
        throw new AuraHandledException('Submission failed: ' + e.getMessage());
    }
}

}