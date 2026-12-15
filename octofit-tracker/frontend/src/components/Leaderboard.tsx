import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';

type Ranking = {
  teamName: string;
  totalPoints: number;
  rank: number;
};

export default function Leaderboard() {
  const [rankings, setRankings] = useState<Ranking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    getJson<{ leaderboard: Ranking[] }>('/api/leaderboard')
      .then(({ leaderboard: data }) => {
        if (!cancelled) setRankings(data);
      })
      .catch((reason: unknown) => {
        if (!cancelled) {
          const detail = reason instanceof Error ? reason.message : 'Unknown error';
          setError(`Unable to load leaderboard: ${detail}`);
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
        <h2 className="h4">Leaderboard</h2>
        {loading ? (
          <p role="status">Loading leaderboard...</p>
        ) : error ? (
          <p role="alert">{error}</p>
        ) : rankings.length === 0 ? (
          <p>No leaderboard rankings found.</p>
        ) : (
          <ol>
            {rankings.map((ranking, index) => (
              <li key={`${ranking.teamName}-${index}`}>
                Rank {ranking.rank}: {ranking.teamName} - {ranking.totalPoints} points
              </li>
            ))}
          </ol>
        )}
      </div>
    </section>
  );
}
