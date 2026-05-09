import React from 'react';
import {
  Paper,
  Typography,
  List,
  ListItem,
  ListItemText,
  Divider,
} from '@mui/material';

interface Activity {
  id: number;
  title: string;
  description: string;
  timestamp: string;
}

interface RecentActivityProps {
  activities: Activity[];
}

const RecentActivity: React.FC<RecentActivityProps> = ({ activities }) => {
  return (
    <Paper elevation={2} sx={{ p: 3 }}>
      <Typography variant="h6" gutterBottom>
        Recent Activity
      </Typography>
      <List>
        {activities.length === 0 ? (
          <Typography color="text.secondary" sx={{ py: 2 }}>
            No recent activity
          </Typography>
        ) : (
          activities.map((activity, index) => (
            <React.Fragment key={activity.id}>
              {index > 0 && <Divider />}
              <ListItem>
                <ListItemText
                  primary={activity.title}
                  secondary={
                    <>
                      {activity.description} • {activity.timestamp}
                    </>
                  }
                />
              </ListItem>
            </React.Fragment>
          ))
        )}
      </List>
    </Paper>
  );
};

export default RecentActivity;
