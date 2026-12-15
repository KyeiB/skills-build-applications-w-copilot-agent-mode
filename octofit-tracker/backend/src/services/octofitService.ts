import { Activity, Team, User, Workout } from '../models/index.js';
import mongoose from 'mongoose';

export async function listActivities() {
  return Activity.find().lean();
}

export async function createActivity(input: unknown) {
  if (!input || typeof input !== 'object') {
    throw Object.assign(new Error('Invalid activity input'), { status: 400 });
  }

  const { userId, teamId, type, minutes } = input as {
    userId?: unknown;
    teamId?: unknown;
    type?: unknown;
    minutes?: unknown;
  };
  if (
    typeof userId !== 'string'
    || !mongoose.isValidObjectId(userId)
    || typeof teamId !== 'string'
    || !mongoose.isValidObjectId(teamId)
    || typeof type !== 'string'
    || type.trim().length === 0
    || typeof minutes !== 'number'
    || !Number.isFinite(minutes)
    || minutes <= 0
  ) {
    throw Object.assign(new Error('Invalid activity input'), { status: 400 });
  }

  const [user, team] = await Promise.all([
    User.findById(userId).lean(),
    Team.exists({ _id: teamId }),
  ]);
  if (!user || !team) {
    throw Object.assign(new Error('Activity user or team was not found'), { status: 400 });
  }
  if (!user.team || user.team.toString() !== teamId) {
    throw Object.assign(new Error('Activity team does not match the user team'), { status: 400 });
  }

  return Activity.create({
    user: userId,
    team: teamId,
    type,
    minutes,
    points: minutes,
    occurredAt: new Date(),
  });
}

export async function listTeams() {
  return Team.find().lean();
}

export async function createTeam(input: unknown) {
  if (!input || typeof input !== 'object') {
    throw Object.assign(new Error('Invalid team input'), { status: 400 });
  }

  const { name, mascot, members } = input as {
    name?: unknown;
    mascot?: unknown;
    members?: unknown;
  };
  const memberIds = members as string[] | undefined;
  if (
    typeof name !== 'string'
    || name.trim().length === 0
    || typeof mascot !== 'string'
    || mascot.trim().length === 0
    || (
      members !== undefined
      && (
        !Array.isArray(members)
        || members.some((member) => typeof member !== 'string' || !mongoose.isValidObjectId(member))
      )
    )
  ) {
    throw Object.assign(new Error('Invalid team input'), { status: 400 });
  }

  if (memberIds !== undefined) {
    const uniqueIds = [...new Set(memberIds)];
    const existingMemberCount = await User.countDocuments({
      _id: { $in: uniqueIds },
    });
    if (existingMemberCount !== uniqueIds.length) {
      throw Object.assign(new Error('A team member was not found'), { status: 400 });
    }
  }

  return Team.create({ name, mascot, members: memberIds });
}

export async function getLeaderboard() {
  const entries = await Activity.aggregate([
    { $group: { _id: '$team', totalPoints: { $sum: '$points' } } },
    {
      $lookup: {
        from: Team.collection.name,
        localField: '_id',
        foreignField: '_id',
        as: 'team',
      },
    },
    { $unwind: '$team' },
    { $sort: { totalPoints: -1 } },
    { $project: { _id: 0, teamName: '$team.name', totalPoints: 1 } },
  ]);

  return entries.map((entry, index) => ({ ...entry, rank: index + 1 }));
}

export async function suggestWorkouts(userEmail: string) {
  const user = await User.findOne({ email: userEmail }).lean();
  if (!user) {
    throw Object.assign(new Error('User was not found'), { status: 404 });
  }

  const recentActivity = await Activity.findOne({ user: user._id })
    .sort({ occurredAt: -1 })
    .lean();
  const activityFocus = recentActivity?.type === 'strength'
    ? 'strength'
    : recentActivity?.type === 'run' || recentActivity?.type === 'cycle'
      ? 'endurance'
      : undefined;
  const focus = activityFocus ?? user.fitnessGoal;
  const workout = await Workout.findOne({ focus }).lean();

  if (!workout) {
    return [];
  }

  const reason = activityFocus && recentActivity
    ? `Matches your recent ${recentActivity.type} activity`
    : `Matches your ${focus} fitness goal`;
  return [{ ...workout, reason }];
}

export { User };
