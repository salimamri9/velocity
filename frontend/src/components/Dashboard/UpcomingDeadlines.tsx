import React from 'react';
import {
  Paper,
  Typography,
  List,
  ListItem,
  ListItemText,
  Chip,
  Divider,
} from '@mui/material';

interface Deadline {
  id: number;
  title: string;
  course: string;
  dueDate: string;
  status: 'urgent' | 'soon' | 'upcoming';
}

interface UpcomingDeadlinesProps {
  deadlines: Deadline[];
}

const UpcomingDeadlines: React.FC<UpcomingDeadlinesProps> = ({ deadlines }) => {
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'urgent':
        return 'error';
      case 'soon':
        return 'warning';
      default:
        return 'info';
    }
  };

  return (
    <Paper elevation={2} sx={{ p: 3 }}>
      <Typography variant="h6" gutterBottom>
        Upcoming Deadlines
      </Typography>
      <List>
        {deadlines.length === 0 ? (
          <Typography color="text.secondary" sx={{ py: 2 }}>
            No upcoming deadlines
          </Typography>
        ) : (
          deadlines.map((deadline, index) => (
            <React.Fragment key={deadline.id}>
              {index > 0 && <Divider />}
              <ListItem>
                <ListItemText
                  primary={deadline.title}
                  secondary={
                    <>
                      {deadline.course} • Due: {deadline.dueDate}
                    </>
                  }
                />
                <Chip
                  label={deadline.status.toUpperCase()}
                  color={getStatusColor(deadline.status) as any}
                  size="small"
                />
              </ListItem>
            </React.Fragment>
          ))
        )}
      </List>
    </Paper>
  );
};

export default UpcomingDeadlines;
