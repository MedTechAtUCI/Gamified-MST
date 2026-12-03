"use client";

import { useState, useEffect, Suspense } from "react";
import TitlePage from "@/app/components/TitlePage/TitlePage";
import TaskPage from "@/app/components/TaskPage/TaskPage";
import { fetchUserState } from "@/app/utils/FetchUserState";
import {
    areAllSetsCompleted,
    getSessionSet,
    getNextSet,
} from "@/app/utils/SetAssignment";
import { useSearchParams } from "next/navigation";
import config from "@/configs";
const ACTIVE_ROUTE = "gamified-mst";

function GamifiedMSTContent() {
    const searchParams = useSearchParams();
    const hasConsented = searchParams.get("consented") === "true";
    const isTestMode = searchParams.get("test") === "true";
    const usingConsentForm = config.consent_form;

    const [loading, setLoading] = useState(true);
    const [urlParams, setUrlParams] = useState({ pid: "", sid: "", study: "" });
    const [demographics, setDemographics] = useState({
        age: 18,
        gender: "",
        ethnicity: "",
        race: "",
        handedness: "",
        education: 0,
        colorblindness: "",
    });
    const [gameSet, setGameSet] = useState<number>(1);
    const [gameWeek, setGameWeek] = useState<number>(1);

    useEffect(() => {
        const initializeStudy = async () => {
            if (typeof window === "undefined") return;
            if (usingConsentForm && !hasConsented) {
              setLoading(false);
              return;
            }

            const pid = searchParams.get("PROLIFIC_PID") || "guest_user";
            const sid = searchParams.get("SESSION_ID") || "test_session";
            const study = searchParams.get("STUDY_ID") || "test_study";

            setUrlParams({ pid, sid, study });

            if (usingConsentForm) {
              const savedDemos = window.sessionStorage.getItem(
                "mst_test_demographics",
              );
              if (savedDemos) {
                const parsed = JSON.parse(savedDemos);
                setDemographics({
                  age: parsed.participantAge,
                  gender: parsed.participantGender,
                  ethnicity: parsed.participantEthnicity,
                  race: parsed.participantRace,
                  handedness: parsed.participantHandedness,
                  education: parsed.participantEducation,
                  colorblindness: parsed.participantColorblindness,
                });
              }
            }

            // In test mode, skip DB fetch and use default set/week values
            if (isTestMode) {
                setLoading(false);
                return;
            }

            try {
                const state = await fetchUserState(pid, sid);
                if (areAllSetsCompleted(state)) {
                    // to go questionnaire
                    window.location.href = "/questionnaire";
                    // after questionnaire, go to prolific
                    // window.location.href = process.env.NEXT_PUBLIC_PROLIFIC_COMPLETE_STUDY || 'https://app.prolific.com/submissions/complete';
                    return;
                }

                const assignedSet =
                    getSessionSet(state, sid) || getNextSet(state) || 1;
                setGameSet(assignedSet);

                const completedCount =
                    state?.sessions?.filter((s: any) => s.completed).length ||
                    0;
                setGameWeek(completedCount + 1);
            } catch (error) {
                console.error(
                    "Database fetch failed, falling back to default",
                    error,
                );
            } finally {
                setLoading(false);
            }
        };

        initializeStudy();
    }, [hasConsented, isTestMode, searchParams]);

    if (usingConsentForm && !hasConsented) {
      return <TitlePage route={ACTIVE_ROUTE} />;
    }

    if (loading) {
        return (
            <div className="flex h-screen items-center justify-center">
                Initializing task...
            </div>
        );
    }

    return (
      <TaskPage
        taskType="Imbal2x3"
        prolificPID={urlParams.pid}
        studyID={urlParams.study}
        sessionID={urlParams.sid}
        participantAge={usingConsentForm ? demographics.age : undefined}
        participantGender={usingConsentForm ? demographics.gender : undefined}
        participantEthnicity={
          usingConsentForm ? demographics.ethnicity : undefined
        }
        participantRace={usingConsentForm ? demographics.race : undefined}
        participantHandedness={
          usingConsentForm ? demographics.handedness : undefined
        }
        participantEducation={
          usingConsentForm ? demographics.education : undefined
        }
        participantColorblindness={
          usingConsentForm ? demographics.colorblindness : undefined
        }
        gameSet={gameSet}
        gameWeek={gameWeek}
      />
    );
}

export default function Page() {
    return (
        <Suspense
            fallback={
                <div className="flex h-screen items-center justify-center">
                    Loading...
                </div>
            }
        >
            <GamifiedMSTContent />
        </Suspense>
    );
}
