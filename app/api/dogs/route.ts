import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { calculateDailyCalories } from '@/lib/nutrition-utils';

export const dynamic = 'force-dynamic';

// GET all dogs for logged-in user
export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const userId = (session.user as any)?.id;

    const dogs = await prisma.dogProfile.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({ dogs });
  } catch (error) {
    console.error('Get dogs error:', error);
    return NextResponse.json({ error: 'Failed to fetch dogs' }, { status: 500 });
  }
}

// POST create new dog profile
export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const userId = (session.user as any)?.id;
    const body = await req.json();

    const {
      name,
      breed,
      weight,
      age,
      size,
      lifeStage,
      activityLevel,
      allergies,
      healthConditions,
      dietaryRestrictions,
      medications,
      nutritionPhilosophy,
      tcvmConstitution,
      tcvmThermalNature,
      ayurvedicDosha,
      conditionDiet,
    } = body;

    if (!name || !weight || !age || !size || !lifeStage || !activityLevel) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    // Calculate daily calories
    const dailyCalories = calculateDailyCalories(
      parseFloat(weight),
      parseFloat(age),
      activityLevel,
      lifeStage
    );

    const dog = await prisma.dogProfile.create({
      data: {
        userId,
        name,
        breed: breed ?? null,
        weight: parseFloat(weight),
        age: parseFloat(age),
        size,
        lifeStage,
        activityLevel,
        allergies: allergies ?? [],
        healthConditions: healthConditions ?? [],
        dietaryRestrictions: dietaryRestrictions ?? [],
        medications: medications ?? [],
        nutritionPhilosophy: nutritionPhilosophy ?? null,
        tcvmConstitution: tcvmConstitution ?? null,
        tcvmThermalNature: tcvmThermalNature ?? null,
        ayurvedicDosha: ayurvedicDosha ?? null,
        conditionDiet: conditionDiet ?? null,
        dailyCalories,
      },
    });

    return NextResponse.json({ dog }, { status: 201 });
  } catch (error: any) {
    console.error('Create dog error:', error);
    // Return more detailed error for debugging
    const errorMessage = error?.message || 'Failed to create dog profile';
    const errorCode = error?.code || 'UNKNOWN';
    return NextResponse.json({ 
      error: 'Failed to create dog profile',
      details: process.env.NODE_ENV === 'development' ? { message: errorMessage, code: errorCode } : undefined
    }, { status: 500 });
  }
}