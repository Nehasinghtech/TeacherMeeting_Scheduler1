import { Response } from 'express';
import Meeting from '../models/Meeting.js';
import Attendance from '../models/Attendance.js';
import AuditLog from '../models/AuditLog.js';
import { AuthRequest } from '../middleware/auth.js';

/**
 * Get Analytics overview for the Teacher dashboard
 */
export const getAnalyticsOverview = async (req: AuthRequest, res: Response) => {
  const teacherId = req.user!._id;

  try {
    const meetings = await Meeting.find({ organizer: teacherId });
    const meetingIds = meetings.map((m) => m._id);

    const totalMeetings = meetings.length;
    const upcomingMeetings = meetings.filter((m) => m.status === 'Upcoming').length;
    const completedMeetings = meetings.filter((m) => m.status === 'Completed').length;
    const cancelledMeetings = meetings.filter((m) => m.status === 'Cancelled').length;

    // Fetch all attendance records for these meetings
    const attendanceRecords = await Attendance.find({ meeting: { $in: meetingIds } });

    const totalSlots = attendanceRecords.length;
    const presentRecords = attendanceRecords.filter((a) => a.status === 'Present' || a.status === 'Late');
    const absentRecords = attendanceRecords.filter((a) => a.status === 'Absent');

    const attendanceRate = totalSlots > 0 ? Math.round((presentRecords.length / totalSlots) * 100) : 0;
    const noShowRate = totalSlots > 0 ? Math.round((absentRecords.length / totalSlots) * 100) : 0;

    // Calculate average duration
    const checkinRecords = attendanceRecords.filter((a) => a.duration && a.duration > 0);
    const avgDuration = checkinRecords.length > 0
      ? Math.round(checkinRecords.reduce((sum, curr) => sum + (curr.duration || 0), 0) / checkinRecords.length)
      : 0;

    // Attendance stats by type of meeting
    const meetingTypes = [
      'Interview',
      'Technical Assessment',
      'Training',
      'Classroom',
      'Mentorship',
      'Mock Interview',
      'Group Discussion',
    ];

    const statsByType = await Promise.all(
      meetingTypes.map(async (type) => {
        const typeMeetings = meetings.filter((m) => m.type === type);
        const typeMeetingIds = typeMeetings.map((m) => m._id);
        const typeAttendance = attendanceRecords.filter((a) => typeMeetingIds.map(String).includes(String(a.meeting)));

        const total = typeAttendance.length;
        const present = typeAttendance.filter((a) => a.status === 'Present' || a.status === 'Late').length;
        const rate = total > 0 ? Math.round((present / total) * 100) : 0;

        return { type, count: typeMeetings.length, attendanceRate: rate };
      })
    );

    return res.json({
      totalMeetings,
      upcomingMeetings,
      completedMeetings,
      cancelledMeetings,
      attendanceRate,
      noShowRate,
      averageDurationMinutes: avgDuration,
      statsByType,
    });
  } catch (error) {
    console.error('Analytics overview error:', error);
    return res.status(500).json({ message: 'Internal server error' });
  }
};

/**
 * Get detailed report list for a meeting or all meetings
 */
export const getDetailedReport = async (req: AuthRequest, res: Response) => {
  const teacherId = req.user!._id;
  const { meetingId } = req.query;

  try {
    let meetingsQuery: any = { organizer: teacherId };
    if (meetingId) {
      meetingsQuery._id = meetingId;
    }

    const meetings = await Meeting.find(meetingsQuery).sort({ startTime: -1 });
    const meetingIds = meetings.map((m) => m._id);

    const attendance = await Attendance.find({ meeting: { $in: meetingIds } })
      .populate('user', 'name email')
      .populate('meeting', 'title type startTime endTime');

    return res.json(attendance);
  } catch (error) {
    console.error('Detailed report error:', error);
    return res.status(500).json({ message: 'Internal server error' });
  }
};

/**
 * Export report in Excel (CSV) or PDF (HTML printable) format
 */
export const exportReport = async (req: AuthRequest, res: Response) => {
  const teacherId = req.user!._id;
  const { format, meetingId } = req.query; // format: 'excel' or 'pdf'

  try {
    let meetingsQuery: any = { organizer: teacherId };
    if (meetingId) {
      meetingsQuery._id = meetingId;
    }

    const meetings = await Meeting.find(meetingsQuery).sort({ startTime: -1 });
    const meetingIds = meetings.map((m) => m._id);

    const records = await Attendance.find({ meeting: { $in: meetingIds } })
      .populate('user', 'name email')
      .populate('meeting', 'title type startTime endTime');

    // Create Audit Log
    await AuditLog.create({
      user: teacherId,
      action: 'REPORT_DOWNLOAD',
      details: { format, meetingId },
      ipAddress: req.ip,
    });

    if (format === 'excel') {
      // Generate CSV content
      let csvContent = 'Meeting Title,Meeting Type,Candidate Name,Candidate Email,Join Time,Leave Time,Duration (Mins),Status\n';
      
      records.forEach((record: any) => {
        const mTitle = `"${record.meeting?.title || 'N/A'}"`;
        const mType = record.meeting?.type || 'N/A';
        const uName = record.user?.name || 'N/A';
        const uEmail = record.user?.email || 'N/A';
        const join = record.joinTime ? new Date(record.joinTime).toISOString() : 'N/A';
        const leave = record.leaveTime ? new Date(record.leaveTime).toISOString() : 'N/A';
        const duration = record.duration || 0;
        const status = record.status;
        
        csvContent += `${mTitle},${mType},${uName},${uEmail},${join},${leave},${duration},${status}\n`;
      });

      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename=attendance_report_${Date.now()}.csv`);
      return res.status(200).send(csvContent);
    } else {
      // Generate Beautiful Printable HTML (which is easily printable/saveable to PDF by client)
      let htmlContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Attendance Report</title>
        <style>
          body { font-family: Arial, sans-serif; padding: 20px; color: #333; }
          h1 { color: #4f46e5; border-bottom: 2px solid #e5e7eb; padding-bottom: 10px; }
          .summary { margin-bottom: 20px; font-size: 14px; color: #555; }
          table { width: 100%; border-collapse: collapse; margin-top: 20px; }
          th, td { border: 1px solid #ddd; padding: 12px; text-align: left; }
          th { background-color: #f3f4f6; font-weight: bold; }
          tr:nth-child(even) { background-color: #f9fafb; }
          .status-Present { color: #10b981; font-weight: bold; }
          .status-Late { color: #f59e0b; font-weight: bold; }
          .status-Left-Early { color: #ef4444; font-weight: bold; }
          .status-Absent { color: #6b7280; font-weight: bold; }
        </style>
      </head>
      <body>
        <h1>Attendance Summary Report</h1>
        <div class="summary">
          <p>Generated on: ${new Date().toLocaleString()}</p>
          <p>Total Records: ${records.length}</p>
        </div>
        <table>
          <thead>
            <tr>
              <th>Meeting</th>
              <th>Type</th>
              <th>Candidate</th>
              <th>Email</th>
              <th>Join Time</th>
              <th>Leave Time</th>
              <th>Duration</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
      `;

      records.forEach((record: any) => {
        const joinStr = record.joinTime ? new Date(record.joinTime).toLocaleTimeString() : '-';
        const leaveStr = record.leaveTime ? new Date(record.leaveTime).toLocaleTimeString() : '-';
        const statusClass = record.status.replace(' ', '-');

        htmlContent += `
          <tr>
            <td><strong>${record.meeting?.title || 'N/A'}</strong></td>
            <td>${record.meeting?.type || 'N/A'}</td>
            <td>${record.user?.name || 'N/A'}</td>
            <td>${record.user?.email || 'N/A'}</td>
            <td>${joinStr}</td>
            <td>${leaveStr}</td>
            <td>${record.duration || 0} mins</td>
            <td><span class="status-${statusClass}">${record.status}</span></td>
          </tr>
        `;
      });

      htmlContent += `
          </tbody>
        </table>
      </body>
      </html>
      `;

      res.setHeader('Content-Type', 'text/html');
      res.setHeader('Content-Disposition', `attachment; filename=attendance_report_${Date.now()}.html`);
      return res.status(200).send(htmlContent);
    }
  } catch (error) {
    console.error('Export report error:', error);
    return res.status(500).json({ message: 'Internal server error' });
  }
};
