import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';

type Activity = {
  type: string;
  minutes: number;
  points: number;
};

export default function Activities() {
  const [activities, setActivities] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    getJson<{ activities: Activity[] }>('/api/activities')
      .then(({ activities: data }) => {
        if (!cancelled) setActivities(data);
      })
      .catch((reason: unknown) => {
        if (!cancelled) {
          const detail = reason instanceof Error ? reason.message : 'Unknown error';
          setError(`Unable to load activities: ${detail}`);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <section className="card h-100">
      <div className="card-body">
        <h2 className="h4">Activities</h2>
        {loading ? (
          <p role="status">Loading activities...</p>
        ) : error ? (
          <p role="alert">{error}</p>
        ) : activities.length === 0 ? (
          <p>No activities found.</p>
        ) : (
          <ul>
            {activities.map((activity, index) => (
              <li key={`${activity.type}-${index}`}>
                {activity.type}: {activity.minutes} minutes, {activity.points} points
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
