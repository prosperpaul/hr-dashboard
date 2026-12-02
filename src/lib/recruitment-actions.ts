"use server";

import { ActionError, toResult, type ActionResult } from "@/lib/action-result";
import { assertNotDemo } from "@/lib/demo-guard";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { canManageRecruitment } from "@/lib/permissions";
import {
  JOB_STATUSES,
  EMPLOYMENT_TYPES,
  CANDIDATE_STAGES,
  type JobInput,
  type CandidateInput,
} from "@/lib/recruitment";

async function assertCanManage(): Promise<void> {
  const session = await auth();
  if (!canManageRecruitment(session?.user?.role)) {
    throw new ActionError("Not authorized to manage recruitment.");
  }
}

// ---- Jobs ----------------------------------------------------------------

export async function createJob(data: JobInput): Promise<ActionResult<void>> {
  return toResult(async () => {
    await assertCanManage();
    if (!data.title.trim()) throw new ActionError("Please enter a job title.");
    await prisma.job.create({
      data: {
        title: data.title.trim(),
        departmentId: data.departmentId || null,
        location: data.location.trim() || null,
        type: EMPLOYMENT_TYPES.includes(data.type as (typeof EMPLOYMENT_TYPES)[number]) ? data.type : "Full-time",
        status: JOB_STATUSES.includes(data.status as (typeof JOB_STATUSES)[number]) ? data.status : "Open",
        description: data.description.trim() || null,
      },
    });
    revalidatePath("/recruitment");
  });
}

export async function updateJob(id: string, data: JobInput): Promise<ActionResult<void>> {
  return toResult(async () => {
    await assertCanManage();
    if (!data.title.trim()) throw new ActionError("Please enter a job title.");
    await prisma.job.update({
      where: { id },
      data: {
        title: data.title.trim(),
        departmentId: data.departmentId || null,
        location: data.location.trim() || null,
        // Same fallback as createJob: an unrecognized value (a stale form, a
        // tampered request) falls back to a safe default instead of writing
        // an out-of-enum string that the UI's status/type filters won't match.
        type: EMPLOYMENT_TYPES.includes(data.type as (typeof EMPLOYMENT_TYPES)[number]) ? data.type : "Full-time",
        status: JOB_STATUSES.includes(data.status as (typeof JOB_STATUSES)[number]) ? data.status : "Open",
        description: data.description.trim() || null,
      },
    });
    revalidatePath("/recruitment");
  });
}

export async function deleteJob(id: string): Promise<ActionResult<void>> {
  return toResult(async () => {
    await assertCanManage();
    await assertNotDemo();
    await prisma.job.delete({ where: { id } }); // cascades to its candidates
    revalidatePath("/recruitment");
  });
}

// ---- Candidates ----------------------------------------------------------

export async function createCandidate(data: CandidateInput): Promise<ActionResult<void>> {
  return toResult(async () => {
    await assertCanManage();
    if (!data.jobId) throw new ActionError("Missing job.");
    if (!data.name.trim()) throw new ActionError("Please enter the candidate's name.");
    // The job might have been deleted (e.g. in another tab) after this form
    // was opened. Check first, so that case gets a clear message instead of
    // a raw foreign-key error from Prisma.
    const job = await prisma.job.findUnique({ where: { id: data.jobId }, select: { id: true } });
    if (!job) throw new ActionError("That job no longer exists.");
    await prisma.candidate.create({
      data: {
        jobId: data.jobId,
        name: data.name.trim(),
        email: data.email.trim() || null,
        stage: CANDIDATE_STAGES.includes(data.stage as (typeof CANDIDATE_STAGES)[number]) ? data.stage : "Applied",
        notes: data.notes.trim() || null,
      },
    });
    revalidatePath("/recruitment");
  });
}

// Move a candidate along the pipeline.
export async function setCandidateStage(id: string, stage: string): Promise<ActionResult<void>> {
  return toResult(async () => {
    await assertCanManage();
    if (!CANDIDATE_STAGES.includes(stage as (typeof CANDIDATE_STAGES)[number])) {
      throw new ActionError("Invalid stage.");
    }
    await prisma.candidate.update({ where: { id }, data: { stage } });
    revalidatePath("/recruitment");
  });
}

export async function deleteCandidate(id: string): Promise<ActionResult<void>> {
  return toResult(async () => {
    await assertCanManage();
    await assertNotDemo();
    await prisma.candidate.delete({ where: { id } });
    revalidatePath("/recruitment");
  });
}
