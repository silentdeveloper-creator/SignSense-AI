import { SampleSignPreset } from "../types";
import schoolZoneImg from "../assets/images/school_zone_sign_1787541916266.jpg";
import roadWorkImg from "../assets/images/road_work_sign_1787541931156.jpg";
import transitSafetyImg from "../assets/images/transit_safety_sign_1787541947237.jpg";
import nycParkingImg from "../assets/images/nyc_parking_sign_1787541960213.jpg";

export const SAMPLE_SIGNS: SampleSignPreset[] = [
  {
    id: "school-zone-speed",
    title: "School Zone Speed Limit",
    category: "Road & Traffic",
    description: "Red circular speed limit sign showing 40 with a yellow 'SCHOOL ZONE' panel below it.",
    imageUrl: schoolZoneImg,
  },
  {
    id: "road-work-ahead",
    title: "Construction & Road Work Ahead",
    category: "Public Notice",
    description: "Orange diamond warning sign with 'ROAD WORK AHEAD' and 'EXPECT DELAYS'.",
    imageUrl: roadWorkImg,
  },
  {
    id: "bilingual-transit",
    title: "Bilingual Transit Safety Notice",
    category: "Transit",
    description: "Subway and train safety sign: 'CAUTION: DO NOT CROSS TRACKS' with bilingual warning.",
    imageUrl: transitSafetyImg,
  },
  {
    id: "nyc-parking-tow",
    title: "NYC Parking & Tow Restriction",
    category: "Parking",
    description: "Multi-rule street parking sign with street cleaning hours and 2-hour parking regulations.",
    imageUrl: nycParkingImg,
  },
];
