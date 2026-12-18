
import express from "express";
import cors from "cors";
import {
  PutCommand,
  ScanCommand,
  GetCommand,
  UpdateCommand,
} from "@aws-sdk/lib-dynamodb";
import { dynamodb } from "../src/aws/dynamodb.js";

const app = express();

app.use(cors());
app.use(express.json());

const PORT = 3001;
const TABLE_NAME = "SecretSantaExchanges";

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

    const exchange = {
      exchangeCode: code,
      name,
      budget: Number(budget),
      participants: [],
      createdAt: new Date().toISOString(),
    };

    await dynamodb.send(
      new PutCommand({
        TableName: TABLE_NAME,
        Item: exchange,
      })
    );

    res.status(201).json({
      message: "Exchange created successfully!",
      exchange,
    });
  } catch (error) {
    console.error("Create exchange error:", error);
    res.status(500).json({ message: "Could not create exchange." });
  }
});

// Get all exchanges (temporary development route)
app.get("/api/exchanges", async (req, res) => {
  try {
    const result = await dynamodb.send(
      new ScanCommand({ TableName: TABLE_NAME })
    );

    res.json(result.Items || []);
  } catch (error) {
    console.error("Fetch exchanges error:", error);
    res.status(500).json({ message: "Could not fetch exchanges." });
  }
});

app.post("/api/exchanges/:code/join", async (req, res) => {
  try {
    const code = req.params.code.toUpperCase();
    const { participantName } = req.body;

    if (!participantName || !participantName.trim()) {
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

    const exchange = result.Item;

    const alreadyJoined = (exchange.participants || []).some(
      (person) =>
        person.name.toLowerCase() === participantName.trim().toLowerCase()
    );

    if (alreadyJoined) {
      return res.json({
        message: "You have already joined this exchange.",
        exchange,
      });
    }

    const participant = {
      name: participantName.trim(),
      joinedAt: new Date().toISOString(),
      wishlist: [],
    };

    const updated = await dynamodb.send(
      new UpdateCommand({
        TableName: TABLE_NAME,
        Key: { exchangeCode: code },
        UpdateExpression:
          "SET participants = list_append(if_not_exists(participants, :empty), :newParticipant)",
        ExpressionAttributeValues: {
          ":empty": [],
          ":newParticipant": [participant],
        },
        ReturnValues: "ALL_NEW",
      })
    );

    res.json({
      message: "You joined the exchange successfully!",
      exchange: updated.Attributes,
    });
  } catch (error) {
    console.error("Join exchange error:", error);
    res.status(500).json({
      message: "Could not join exchange.",
    });
  }
});

app.post("/api/exchanges/:code/wishlist", async (req, res) => {
  try {
    const code = req.params.code.toUpperCase();
    const { participantName, wishlistItem } = req.body;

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
app.get("/api/exchanges/:code/participants", async (req, res) => {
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
app.post("/api/exchanges/:code/exclusions", async (req, res) => {
  try {
    const code = req.params.code.toUpperCase();
    const { participantName, excludedName } = req.body;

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

app.listen(PORT, () => {
  console.log(`Backend running at http://localhost:${PORT}`);
});
