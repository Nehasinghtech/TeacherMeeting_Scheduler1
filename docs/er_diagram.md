# Database ER Diagram

This document presents the MongoDB collection relationships and fields schema description.

```mermaid
erDiagram
    USER {
        ObjectId _id PK
        string googleId UK
        string name
        string email UK
        string profileImage
        string role "Teacher | Candidate"
        date lastLoginTimestamp
        date createdAt
        date updatedAt
    }

    MEETING {
        ObjectId _id PK
        string title
        string description
        string type "Interview | Technical Assessment | Training | Classroom | Mentorship | Mock Interview | Group Discussion"
        ObjectId organizer FK "UserRef"
        ObjectIdArray participants FK "UserRef"
        date startTime
        date endTime
        string googleCalendarEventId
        string googleMeetLink
        string status "Upcoming | Completed | Cancelled"
        string notes
        object recurrence
        date createdAt
        date updatedAt
    }

    ATTENDANCE {
        ObjectId _id PK
        ObjectId meeting FK "MeetingRef"
        ObjectId user FK "UserRef (Candidate)"
        date joinTime
        date leaveTime
        int duration "minutes"
        string status "Present | Late | Left Early | Absent"
        date createdAt
        date updatedAt
    }

    AVAILABILITY {
        ObjectId _id PK
        ObjectId teacher FK "UserRef (Teacher)"
        object workingHours "start, end"
        intArray workingDays "0=Sunday to 6=Saturday"
        dateArray holidays
        objectArray blockedSlots "title, start, end"
        date createdAt
        date updatedAt
    }

    AUDIT_LOG {
        ObjectId _id PK
        ObjectId user FK "UserRef"
        string action "LOGIN | MEETING_CREATE | MEETING_UPDATE | MEETING_CANCEL | ATTENDANCE_UPDATE | REPORT_DOWNLOAD"
        mixed details
        string ipAddress
        date timestamp
    }

    USER ||--o{ MEETING : "organizes"
    USER ||--o{ MEETING : "attends (participant)"
    USER ||--o| AVAILABILITY : "configures"
    USER ||--o{ ATTENDANCE : "has logs"
    USER ||--o{ AUDIT_LOG : "triggers"

    MEETING ||--o{ ATTENDANCE : "has records"
```

## Schema Descriptions

1. **User Collection**: Stores demographic and OAuth login state. A unique index is placed on `googleId` and `email`.
2. **Meeting Collection**: Tracks sessions scheduled by Teachers. A compound index is placed on `startTime` and `endTime` to assist scheduler checks.
3. **Attendance Collection**: Stores check-in and checkout history. A unique compound index is placed on `{ meeting: 1, user: 1 }` to guarantee a candidate has only a single log document per class.
4. **Availability Collection**: Configuration record per teacher. A unique index is enforced on `teacher` to guarantee one configuration profile per teacher.
5. **AuditLog Collection**: Immutable record of actions performed in the dashboard.
