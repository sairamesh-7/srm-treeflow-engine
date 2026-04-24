# TreeFlow Engine

A REST API and web interface for processing and visualizing hierarchical node relationships. This engine parses node edges (e.g., "A->B"), constructs tree hierarchies, detects cycles, and provides both programmatic and visual access to the results.

## Features

- **Edge Processing**: Parses and validates hierarchical edges in the format `Parent->Child`
- **Tree Construction**: Builds nested tree structures from valid edges
- **Cycle Detection**: Identifies cyclic relationships within hierarchies
- **Duplicate Handling**: Applies "diamond rule" (first parent wins) for conflicting edges
- **Web Interface**: Interactive frontend for inputting edges and visualizing results
- **REST API**: JSON-based API for programmatic access
- **Performance Tracking**: Includes processing time metrics

## Installation

1. Ensure you have Node.js >= 16.0.0 installed
2. Clone or download the project
3. Install dependencies:
   ```bash
   npm install
   ```

## Usage

### Starting the Server

For production:
```bash
npm start
```

For development (with auto-restart):
```bash
npm run dev
```

The server will start on port 3000 (or the port specified in `PORT` environment variable).

### Web Interface

Open your browser and navigate to `http://localhost:3000` to access the web interface. You can:
- Input node edges (one per line, format: `A->B`)
- Load example data
- View processed hierarchies and statistics
- See visual representations of trees and cycles

### API Usage

#### POST /bfhl

Process a list of node edges and return hierarchical information.

**Request Body:**
```json
{
  "data": ["A->B", "A->C", "B->D"]
}
```

**Response:**
```json
{
  "user_id": "SaiRamesh_7",
  "email_id": "sp2610@srmist.edu.in",
  "college_roll_number": "RA2311028010045",
  "hierarchies": [
    {
      "root": "A",
      "tree": {
        "A": {
          "B": {
            "D": {}
          },
          "C": {}
        }
      },
      "depth": 3
    }
  ],
  "invalid_entries": [],
  "duplicate_edges": [],
  "summary": {
    "total_trees": 1,
    "total_cycles": 0,
    "largest_tree_root": "A"
  }
}
```

**Error Response:**
```json
{
  "error": "Missing 'data' field in request body.",
  "example": { "data": ["A->B", "A->C", "B->D"] }
}
```

#### GET /health

Health check endpoint.

**Response:**
```json
{
  "status": "ok",
  "timestamp": "2023-10-01T12:00:00.000Z"
}
```

## Project Structure

```
TreeFlow Engine/
├── server.js          # Main Express server
├── routes/
│   └── bfhl.js        # Core hierarchy processing logic
├── public/
│   ├── index.html     # Frontend HTML
│   ├── app.js         # Frontend JavaScript
│   └── style.css      # Frontend styles
├── package.json       # Project dependencies and scripts
└── LICENSE            # Project license
```

## Dependencies

- **express**: Web framework for Node.js
- **cors**: Cross-origin resource sharing middleware

## Development Dependencies

- **nodemon**: Automatic server restart during development

## License

This project is licensed under the terms specified in the LICENSE file.

## Author

SaiRamesh (RA2311028010045)
Email: sp2610@srmist.edu.in</content>
<parameter name="filePath">c:\Users\sp2610\Desktop\TreeFlow Engine\README.md