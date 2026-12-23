-- Public answers given after ordering, over those the cart line was sold with. Private answers
-- are in private_answer.
ALTER TABLE order_line ADD COLUMN answers jsonb CONSTRAINT order_line_answers_check CHECK (jsonb_typeof(answers) = 'object');
