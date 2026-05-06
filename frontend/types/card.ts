export type Difficulty = "beginner" | "intermediate" | "advanced";
export type CardType = "tip" | "pattern" | "gotcha" | "cli" | "concept";

export type DevCard = {
  _id: string;
  title: string;
  body: string;
  code_snippet?: string | null;
  tags: string[];
  stack_tags: string[];
  difficulty: Difficulty;
  card_type: CardType;
  source_url: string;
  source_name: string;
  published_at: string;
  stats: {
    saves: number;
    useful_votes: number;
    skips: number;
  };
};

export type StackConfig = {
  name: string;
  display: string;
  category: string;
};

