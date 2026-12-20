exports.handler = async (event) => {
  const assignments = event.assignments || [];
  const errors = [];
  const recipients = new Set();

  for (const assignment of assignments) {
    if (assignment.giver === assignment.recipient) {
      errors.push(`${assignment.giver} is assigned to themselves.`);
    }

    if (recipients.has(assignment.recipient)) {
      errors.push(`${assignment.recipient} is assigned more than once.`);
    }

    recipients.add(assignment.recipient);

    const excluded = assignment.exclusions || [];

    if (excluded.includes(assignment.recipient)) {
      errors.push(`${assignment.giver} is matched with an excluded participant.`);
    }
  }

  return { valid: errors.length === 0, errors };
};
