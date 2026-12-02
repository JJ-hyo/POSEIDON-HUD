import raceJson from "@/data/race.json";
import markersJson from "@/data/markers.json";
import courseJson from "@/data/course.json";
import type { RaceConfig } from "@/types/race";
import type { WorldMarker } from "@/types/marker";
import type { Course } from "@/types/course";

// JSON 스키마가 바뀌면 types/ 의 인터페이스도 함께 갱신할 것.
export const raceConfig = raceJson as RaceConfig;
export const markers = markersJson as WorldMarker[];
export const course = courseJson as Course;
