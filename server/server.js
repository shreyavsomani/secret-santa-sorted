import { randomBytes, createHash } from "crypto";
import express from "express";
import cors from "cors";
import {
  PutCommand,
  GetCommand,
  UpdateCommand,
} from "@aws-sdk/lib-dynamodb";
import { dynamodb } from "../src/aws/dynamodb.js";

const app = express();

app.use(cors());
app.use(express.json());

const PORT = 3001;
const TABLE_NAME = "SecretSantaExchanges";
// Verify organiser access
const verifyOrganizer = async (req, res, next) => {
  try {
    const code = req.params.code.toUpperCase();
    const token = req.headers.authorization?.replace("Bearer ", "");

    if (!token) {
      return res.status(401).json({
        message: "Organiser access token is required.",
      });
    }

    const result = await dynamodb.send(
      new GetCommand({
        TableName: TABLE_NAME,
        Key: { exchangeCode: code },
      })
    );

    if (!result.Item || !result.Item.organizerTokenHash) {
      return res.status(404).json({
        message: "Exchange not found or organiser access is not configured.",
      });
    }

    const tokenHash = createHash("sha256")
      .update(token)
      .digest("hex");

    if (tokenHash !== result.Item.organizerTokenHash) {
      return res.status(403).json({
        message: "Invalid organiser access token.",
      });
    }

    next();
  } catch (error) {
    console.error("Organizer verification error:", error);
    res.status(500).json({
      message: "Could not verify organiser access.",
    });
  }
};

// Verify participant access
const verifyParticipant = async (req, res, next) => {
  try {
    const code = req.params.code.toUpperCase();
    const token = req.headers.authorization?.replace("Bearer ", "");

    if (!token) {
      return res.status(401).json({
        message: "Participant access token is required.",
      });
    }

    const result = await dynamodb.send(
      new GetCommand({
        TableName: TABLE_NAME,
        Key: { exchangeCode: code },
      })
    );

    if (!result.Item) {
      return res.status(404).json({
        message: "Exchange not found.",
      });
    }

    const tokenHash = createHash("sha256")
      .update(token)
      .digest("hex");

    const participant = (result.Item.participants || []).find(
      (person) => person.participantTokenHash === tokenHash
    );

    if (!participant) {
      return res.status(403).json({
        message: "Invalid participant access token.",
      });
    }

    req.participantName = participant.name;
    next();
  } catch (error) {
    console.error("Participant verification error:", error);
    res.status(500).json({
      message: "Could not verify participant access.",
    });
  }
};

// Get the logged-in participant's details
app.get("/api/exchanges/:code/me", verifyParticipant, async (req, res) => {
  try {
    const code = req.params.code.toUpperCase();

    const result = await dynamodb.send(
      new GetCommand({
        TableName: TABLE_NAME,
        Key: { exchangeCode: code },
      })
    );

    const participant = result.Item.participants.find(
      (person) => person.name === req.participantName
    );

    res.json({
  participantName: participant.name,
  wishlist: participant.wishlist || [],
  exclusions: participant.excludedNames || [],
});
  } catch (error) {
    console.error("Participant details error:", error);
    res.status(500).json({
      message: "Could not load participant details.",
    });
  }
});

// Test backend
app.get("/", (req, res) => {
  res.send("Secret Santa, Sorted backend is running!");
});

// Create an exchange
app.post("/api/exchanges", async (req, res) => {
  try {
    const { name, budget, code } = req.body;

    if (!name || !budget || !code) {
      return res.status(400).json({
        message: "Name, budget and code are required.",
      });
    }

    const organizerToken = randomBytes(32).toString("hex");

    const organizerTokenHash = createHash("sha256")
      .update(organizerToken)
      .digest("hex");

    const exchange = {
      exchangeCode: code.toUpperCase(),
      name,
      budget: Number(budget),
      participants: [],
      organizerTokenHash,
      createdAt: new Date().toISOString(),
    };

    await dynamodb.send(
      new PutCommand({
        TableName: TABLE_NAME,
        Item: exchange,
        ConditionExpression: "attribute_not_exists(exchangeCode)",
      })
    );

    res.status(201).json({
      message: "Exchange created successfully!",
      exchange: {
        exchangeCode: exchange.exchangeCode,
        name: exchange.name,
        budget: exchange.budget,
      },
      organizerToken,
    });
  } catch (error) {
    console.error("Create exchange error:", error);

    if (error.name === "ConditionalCheckFailedException") {
      return res.status(409).json({
        message: "This exchange code already exists. Please try again.",
      });
    }

    res.status(500).json({
      message: "Could not create exchange.",
    });
  }
});


app.post("/api/exchanges/:code/join", async (req, res) => {
  try {
    const code = req.params.code.toUpperCase();
    const { participantName } = req.body;

    if (!participantName?.trim()) {
      return res.status(400).json({
        message: "Participant name is required.",
      });
    }

    const result = await dynamodb.send(
      new GetCommand({
        TableName: TABLE_NAME,
        Key: { exchangeCode: code },
      })
    );

    if (!result.Item) {
      return res.status(404).json({
        message: "Exchange not found. Check your invitation code.",
      });
    }

    const participants = result.Item.participants || [];

    const participant = participants.find(
      (person) =>
        person.name.toLowerCase() === participantName.trim().toLowerCase()
    );

    const participantToken = randomBytes(32).toString("hex");

    const participantTokenHash = createHash("sha256")
      .update(participantToken)
      .digest("hex");

    if (participant) {
      participant.participantTokenHash = participantTokenHash;

      await dynamodb.send(
        new UpdateCommand({
          TableName: TABLE_NAME,
          Key: { exchangeCode: code },
          UpdateExpression: "SET participants = :participants",
          ExpressionAttributeValues: {
            ":participants": participants,
          },
        })
      );

      return res.json({
        message: "You have already joined this exchange.",
        exchange: {
          exchangeCode: code,
          name: result.Item.name,
          budget: result.Item.budget,
          wishlist: participant.wishlist || [],
        },
        participantToken,
      });
    }

    const newParticipant = {
      name: participantName.trim(),
      joinedAt: new Date().toISOString(),
      wishlist: [],
      participantTokenHash,
    };

    await dynamodb.send(
      new UpdateCommand({
        TableName: TABLE_NAME,
        Key: { exchangeCode: code },
        UpdateExpression:
          "SET participants = list_append(if_not_exists(participants, :empty), :newParticipant)",
        ExpressionAttributeValues: {
          ":empty": [],
          ":newParticipant": [newParticipant],
        },
      })
    );

    res.json({
      message: "You joined the exchange successfully!",
      exchange: {
        exchangeCode: code,
        name: result.Item.name,
        budget: result.Item.budget,
        wishlist: [],
      },
      participantToken,
    });
  } catch (error) {
    console.error("Join exchange error:", error);
    res.status(500).json({
      message: "Could not join exchange.",
    });
  }
});


app.post("/api/exchanges/:code/wishlist", verifyParticipant, async (req, res) => {
  try {
    const code = req.params.code.toUpperCase();
    const { wishlistItem } = req.body;
const participantName = req.participantName;

    if (!participantName?.trim() || !wishlistItem?.trim()) {
      return res.status(400).json({
        message: "Participant name and wishlist item are required.",
      });
    }

    // Find the exchange
    const result = await dynamodb.send(
      new GetCommand({
        TableName: TABLE_NAME,
        Key: { exchangeCode: code },
      })
    );

    if (!result.Item) {
      return res.status(404).json({
        message: "Exchange not found.",
      });
    }

    // Find the participant
    const participants = result.Item.participants || [];

    const participant = participants.find(
      (person) =>
        person.name.toLowerCase() === participantName.trim().toLowerCase()
    );

    if (!participant) {
      return res.status(404).json({
        message: "Participant not found.",
      });
    }

    // Add the wishlist item
    participant.wishlist = participant.wishlist || [];
    participant.wishlist.push(wishlistItem.trim());

    // Save updated participants in DynamoDB
    await dynamodb.send(
      new UpdateCommand({
        TableName: TABLE_NAME,
        Key: { exchangeCode: code },
        UpdateExpression: "SET participants = :participants",
        ExpressionAttributeValues: {
          ":participants": participants,
        },
      })
    );

    res.json({
      message: "Wishlist item saved successfully!",
      wishlist: participant.wishlist,
    });
  } catch (error) {
    console.error("Wishlist error:", error);
    res.status(500).json({
      message: "Could not save wishlist item.",
    });
  }
});
// Get participants in an exchange
app.get(
  "/api/exchanges/:code/participants",
  verifyOrganizer,
  async (req, res) => {
  try {
    const code = req.params.code.toUpperCase();
    
    const result = await dynamodb.send(
      new GetCommand({
        TableName: TABLE_NAME,
        Key: { exchangeCode: code },
      })
    );

    if (!result.Item) {
      return res.status(404).json({
        message: "Exchange not found.",
      });
    }

    const participants = (result.Item.participants || []).map(
      (person) => ({
        name: person.name,
        joinedAt: person.joinedAt,
      })
    );

    res.json({
      exchangeName: result.Item.name,
      participants,
    });
  } catch (error) {
    console.error("Fetch participants error:", error);
    res.status(500).json({
      message: "Could not fetch participants.",
    });
  }
});

// Add a participant exclusion
app.post("/api/exchanges/:code/exclusions", verifyParticipant, async (req, res) => {
  try {
    const code = req.params.code.toUpperCase();
    const { excludedName } = req.body;
    const participantName = req.participantName;

    if (!participantName?.trim() || !excludedName?.trim()) {
      return res.status(400).json({
        message: "Both participant names are required.",
      });
    }

    if (
      participantName.trim().toLowerCase() ===
      excludedName.trim().toLowerCase()
    ) {
      return res.status(400).json({
        message: "You cannot exclude yourself.",
      });
    }

    const result = await dynamodb.send(
      new GetCommand({
        TableName: TABLE_NAME,
        Key: { exchangeCode: code },
      })
    );

    if (!result.Item) {
      return res.status(404).json({
        message: "Exchange not found.",
      });
    }

    const participants = result.Item.participants || [];

    const participant = participants.find(
      (person) =>
        person.name.toLowerCase() === participantName.trim().toLowerCase()
    );

    const excludedParticipant = participants.find(
      (person) =>
        person.name.toLowerCase() === excludedName.trim().toLowerCase()
    );

    if (!participant || !excludedParticipant) {
      return res.status(404).json({
        message: "One or both participants were not found.",
      });
    }

    participant.excludedNames = participant.excludedNames || [];

    if (
      participant.excludedNames.some(
        (name) => name.toLowerCase() === excludedName.trim().toLowerCase()
      )
    ) {
      return res.json({
        message: "This person is already excluded.",
        exclusions: participant.excludedNames,
      });
    }

    participant.excludedNames.push(excludedParticipant.name);

    await dynamodb.send(
      new UpdateCommand({
        TableName: TABLE_NAME,
        Key: { exchangeCode: code },
        UpdateExpression: "SET participants = :participants",
        ExpressionAttributeValues: {
          ":participants": participants,
        },
      })
    );

    res.json({
      message: "Exclusion saved successfully!",
      exclusions: participant.excludedNames,
    });
  } catch (error) {
    console.error("Exclusion error:", error);
    res.status(500).json({
      message: "Could not save exclusion.",
    });
  }
});

// Generate Secret Santa matches
app.post(
  "/api/exchanges/:code/generate",
  verifyOrganizer,
  async (req, res) => {
  try {
    const code = req.params.code.toUpperCase();

    const result = await dynamodb.send(
      new GetCommand({
        TableName: TABLE_NAME,
        Key: { exchangeCode: code },
      })
    );

    if (!result.Item) {
      return res.status(404).json({
        message: "Exchange not found.",
      });
    }

    const participants = result.Item.participants || [];

    if (participants.length < 3) {
      return res.status(400).json({
        message: "At least 3 participants are required.",
      });
    }

    if (result.Item.assignments?.length) {
      return res.status(409).json({
        message: "Matches have already been generated.",
      });
    }

    const shuffled = [...participants].sort(() => Math.random() - 0.5);

    const assignments = [];
    const usedRecipients = new Set();

    // Try to find a valid recipient for every participant
    function findMatches(index) {
      if (index === shuffled.length) {
        return true;
      }

      const giver = shuffled[index];

      const possibleRecipients = [...participants]
        .filter((recipient) => {
          const samePerson =
            recipient.name.toLowerCase() === giver.name.toLowerCase();

          const alreadyUsed = usedRecipients.has(
            recipient.name.toLowerCase()
          );

          const excluded = (giver.excludedNames || []).some(
            (name) =>
              name.toLowerCase() === recipient.name.toLowerCase()
          );

          return !samePerson && !alreadyUsed && !excluded;
        })
        .sort(() => Math.random() - 0.5);

      for (const recipient of possibleRecipients) {
        usedRecipients.add(recipient.name.toLowerCase());

        assignments.push({
          giver: giver.name,
          recipient: recipient.name,
        });

        if (findMatches(index + 1)) {
          return true;
        }

        assignments.pop();
        usedRecipients.delete(recipient.name.toLowerCase());
      }

      return false;
    }

    const success = findMatches(0);

    if (!success) {
      return res.status(400).json({
        message:
          "No valid matching is possible with the current exclusions. Please review them.",
      });
    }

    await dynamodb.send(
      new UpdateCommand({
        TableName: TABLE_NAME,
        Key: { exchangeCode: code },
        UpdateExpression: "SET assignments = :assignments",
        ExpressionAttributeValues: {
          ":assignments": assignments,
        },
      })
    );

    res.json({
      message: "Secret Santa matches generated successfully!",
      participantCount: participants.length,
    });
  } catch (error) {
    console.error("Generate matches error:", error);

    res.status(500).json({
      message: "Could not generate matches.",
    });
  }
});
// Reveal a participant's Secret Santa match
app.post("/api/exchanges/:code/reveal", verifyParticipant, async (req, res) => {
  try {
    const code = req.params.code.toUpperCase();
    const participantName = req.participantName;

    if (!participantName) {
      return res.status(400).json({
        message: "Participant name is required.",
      });
    }

    const result = await dynamodb.send(
      new GetCommand({
        TableName: TABLE_NAME,
        Key: { exchangeCode: code },
      })
    );

    if (!result.Item) {
      return res.status(404).json({
        message: "Exchange not found.",
      });
    }

    const assignments = result.Item.assignments || [];

    if (assignments.length === 0) {
      return res.status(400).json({
        message: "Matches have not been generated yet.",
      });
    }

    const match = assignments.find(
      (assignment) =>
        assignment.giver.toLowerCase() ===
        participantName.trim().toLowerCase()
    );

    if (!match) {
      return res.status(404).json({
        message: "No match found for this participant.",
      });
    }

    res.json({
      recipient: match.recipient,
    });
  } catch (error) {
    console.error("Reveal match error:", error);

    res.status(500).json({
      message: "Could not reveal your match.",
    });
  }
});

app.listen(PORT, () => {
  console.log(`Backend running at http://localhost:${PORT}`);
});
