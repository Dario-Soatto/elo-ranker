'use client'

import { useState } from 'react'

interface Player {
  id: string
  name: string
  elo: number
}

interface Matchup {
  id: string
  team1: Player[]
  team2: Player[]
  winner: 1 | 2 | null
}

export default function Home() {
  const [players, setPlayers] = useState<Player[]>([])
  const [newPlayerName, setNewPlayerName] = useState('')
  const [gameMode, setGameMode] = useState<'1v1' | '2v2' | null>(null)
  const [currentMatchup, setCurrentMatchup] = useState<Matchup | null>(null)
  const [gameHistory, setGameHistory] = useState<Matchup[]>([])
  
  // New state for manual matchup selection
  const [selectedTeam1, setSelectedTeam1] = useState<Player[]>([])
  const [selectedTeam2, setSelectedTeam2] = useState<Player[]>([])
  const [isSelectingMatchup, setIsSelectingMatchup] = useState(false)
  
  // New state for ELO matchup selection
  const [selectedPlayersForElo, setSelectedPlayersForElo] = useState<Player[]>([])
  const [isSelectingEloMatchup, setIsSelectingEloMatchup] = useState(false)

  const addPlayer = () => {
    if (newPlayerName.trim() === '') return
    
    const newPlayer: Player = {
      id: Date.now().toString(),
      name: newPlayerName.trim(),
      elo: 1000
    }
    
    setPlayers([...players, newPlayer])
    setNewPlayerName('')
  }

  const removePlayer = (id: string) => {
    setPlayers(players.filter(player => player.id !== id))
  }

  // ELO Calculation Functions
  const calculateExpectedScore = (playerElo: number, opponentElo: number): number => {
    return 1 / (1 + Math.pow(10, (opponentElo - playerElo) / 400))
  }

  const calculateNewElo = (currentElo: number, expectedScore: number, actualScore: number, kFactor: number = 32): number => {
    return Math.round(currentElo + kFactor * (actualScore - expectedScore))
  }

  // Start manual matchup selection
  const startMatchupSelection = () => {
    setIsSelectingMatchup(true)
    setSelectedTeam1([])
    setSelectedTeam2([])
  }

  // Start ELO-based matchup selection
  const startEloMatchupSelection = () => {
    setIsSelectingEloMatchup(true)
    setSelectedPlayersForElo([])
  }

  // Add player to ELO selection
  const addToEloSelection = (player: Player) => {
    if (selectedPlayersForElo.length < 4 && !selectedPlayersForElo.some(p => p.id === player.id)) {
      setSelectedPlayersForElo([...selectedPlayersForElo, player])
    }
  }

  // Remove player from ELO selection
  const removeFromEloSelection = (playerId: string) => {
    setSelectedPlayersForElo(selectedPlayersForElo.filter(p => p.id !== playerId))
  }

  // Create ELO-balanced teams
  const createEloMatchup = () => {
    if (selectedPlayersForElo.length !== 4) return

    // Sort players by ELO (highest to lowest)
    const sortedPlayers = [...selectedPlayersForElo].sort((a, b) => b.elo - a.elo)
    
    // Team 1: Highest ELO + Lowest ELO
    // Team 2: 2nd highest + 2nd lowest
    const team1 = [sortedPlayers[0], sortedPlayers[3]] // 1st and 4th (highest + lowest)
    const team2 = [sortedPlayers[1], sortedPlayers[2]] // 2nd and 3rd (middle two)

    const newMatchup: Matchup = {
      id: Date.now().toString(),
      team1,
      team2,
      winner: null
    }
    
    setCurrentMatchup(newMatchup)
    setIsSelectingEloMatchup(false)
    setSelectedPlayersForElo([])
  }

  // Cancel ELO selection
  const cancelEloSelection = () => {
    setIsSelectingEloMatchup(false)
    setSelectedPlayersForElo([])
  }

  // Add player to team (for manual selection)
  const addToTeam = (player: Player, team: 1 | 2) => {
    const playersPerTeam = gameMode === '1v1' ? 1 : 2
    
    if (team === 1) {
      if (selectedTeam1.length < playersPerTeam && !selectedTeam1.some(p => p.id === player.id) && !selectedTeam2.some(p => p.id === player.id)) {
        setSelectedTeam1([...selectedTeam1, player])
      }
    } else {
      if (selectedTeam2.length < playersPerTeam && !selectedTeam2.some(p => p.id === player.id) && !selectedTeam1.some(p => p.id === player.id)) {
        setSelectedTeam2([...selectedTeam2, player])
      }
    }
  }

  // Remove player from team (for manual selection)
  const removeFromTeam = (playerId: string, team: 1 | 2) => {
    if (team === 1) {
      setSelectedTeam1(selectedTeam1.filter(p => p.id !== playerId))
    } else {
      setSelectedTeam2(selectedTeam2.filter(p => p.id !== playerId))
    }
  }

  // Create matchup from manual selections
  const createMatchup = () => {
    const playersPerTeam = gameMode === '1v1' ? 1 : 2
    
    if (selectedTeam1.length === playersPerTeam && selectedTeam2.length === playersPerTeam) {
      const newMatchup: Matchup = {
        id: Date.now().toString(),
        team1: [...selectedTeam1],
        team2: [...selectedTeam2],
        winner: null
      }
      
      setCurrentMatchup(newMatchup)
      setIsSelectingMatchup(false)
      setSelectedTeam1([])
      setSelectedTeam2([])
    }
  }

  // Cancel manual selection
  const cancelSelection = () => {
    setIsSelectingMatchup(false)
    setSelectedTeam1([])
    setSelectedTeam2([])
  }

  // Handle winner selection and ELO updates
  const selectWinner = (winnerTeam: 1 | 2) => {
    if (!currentMatchup) return

    // Calculate team ELOs (average for 2v2)
    const team1Elo = currentMatchup.team1.reduce((sum, p) => sum + p.elo, 0) / currentMatchup.team1.length
    const team2Elo = currentMatchup.team2.reduce((sum, p) => sum + p.elo, 0) / currentMatchup.team2.length

    // Calculate expected scores
    const team1Expected = calculateExpectedScore(team1Elo, team2Elo)
    const team2Expected = calculateExpectedScore(team2Elo, team1Elo)

    // Determine actual scores (1 for win, 0 for loss)
    const team1Score = winnerTeam === 1 ? 1 : 0
    const team2Score = winnerTeam === 2 ? 1 : 0

    // Update player ELOs
    const updatedPlayers = players.map(player => {
      const isInTeam1 = currentMatchup.team1.some(p => p.id === player.id)
      const isInTeam2 = currentMatchup.team2.some(p => p.id === player.id)

      if (isInTeam1) {
        return {
          ...player,
          elo: calculateNewElo(player.elo, team1Expected, team1Score)
        }
      } else if (isInTeam2) {
        return {
          ...player,
          elo: calculateNewElo(player.elo, team2Expected, team2Score)
        }
      }
      return player
    })

    setPlayers(updatedPlayers)

    // Add to history
    const completedMatchup = { ...currentMatchup, winner: winnerTeam }
    setGameHistory([completedMatchup, ...gameHistory])

    // Clear current matchup
    setCurrentMatchup(null)
  }

  // Get available players for manual selection
  const availablePlayers = players.filter(player => 
    !selectedTeam1.some(p => p.id === player.id) && 
    !selectedTeam2.some(p => p.id === player.id)
  )

  // Get available players for ELO selection
  const availablePlayersForElo = players.filter(player => 
    !selectedPlayersForElo.some(p => p.id === player.id)
  )

  const playersPerTeam = gameMode === '1v1' ? 1 : 2
  const canCreateMatchup = selectedTeam1.length === playersPerTeam && selectedTeam2.length === playersPerTeam
  const canCreateEloMatchup = selectedPlayersForElo.length === 4

  return (
    <div className="min-h-screen bg-black p-8">
      <div className="max-w-2xl mx-auto bg-white rounded-lg shadow-md p-6">
        <h1 className="text-3xl font-bold font-mono text-center mb-8 text-gray-800">
          ELO Ranker
        </h1>

        {/* Step 1: Add Players */}
        <div className="mb-8">
          <h2 className="text-xl font-semibold font-mono mb-4 text-gray-700">
            Step 1: Add Players
          </h2>
          
          <div className="flex gap-2 mb-4 font-mono text-gray-700">
            <input
              type="text"
              value={newPlayerName}
              onChange={(e) => setNewPlayerName(e.target.value)}
              placeholder="Enter player name"
              className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              onKeyPress={(e) => e.key === 'Enter' && addPlayer()}
            />
            <button
              onClick={addPlayer}
              className="px-4 py-2 bg-blue-500 text-white rounded-md hover:bg-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              Add Player
            </button>
          </div>

          {/* Player List */}
          <div className="space-y-2">
            {players.map((player) => (
              <div
                key={player.id}
                className="flex justify-between items-center bg-gray-50 p-3 rounded-md"
              >
                <div>
                  <span className="font-medium font-mono text-gray-500">{player.name}</span>
                  <span className="ml-2 text-sm text-gray-500">
                    ELO: {player.elo}
                  </span>
                </div>
                <button
                  onClick={() => removePlayer(player.id)}
                  className="text-red-500 hover:text-red-700 font-medium"
                >
                  Remove
                </button>
              </div>
            ))}
          </div>
          
          <p className="text-sm text-gray-500 mt-2">
            Players added: {players.length}
          </p>
        </div>

        {/* Step 2: Select Game Mode */}
        {players.length >= 2 && (
          <div className="mb-8">
            <h2 className="text-xl font-semibold font-mono mb-4 text-gray-700">
              Step 2: Select Game Mode
            </h2>
            
            <div className="flex gap-4">
              <button
                onClick={() => setGameMode('1v1')}
                className={`px-6 py-3 rounded-md font-medium font-mono transition-colors ${
                  gameMode === '1v1'
                    ? 'bg-green-500 text-white'
                    : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                }`}
              >
                1v1 Mode
                <div className="text-xs mt-1">
                  {players.length >= 2 ? 'Ready' : `Need ${2 - players.length} more`}
                </div>
              </button>
              
              <button
                onClick={() => setGameMode('2v2')}
                disabled={players.length < 4}
                className={`px-6 py-3 rounded-md font-medium font-mono transition-colors ${
                  gameMode === '2v2'
                    ? 'bg-green-500 text-white'
                    : players.length >= 4
                    ? 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                    : 'bg-gray-100 text-gray-400 cursor-not-allowed'
                }`}
              >
                2v2 Mode
                <div className="text-xs mt-1">
                  {players.length >= 4 ? 'Ready' : `Need ${4 - players.length} more`}
                </div>
              </button>
            </div>
          </div>
        )}

        {/* Step 3: Game Area */}
        {gameMode && (
          <div className="mb-8">
            <h2 className="text-xl font-semibold font-mono mb-4 text-gray-700">
              Step 3: Create Matchup
            </h2>
            
            {!currentMatchup && !isSelectingMatchup && !isSelectingEloMatchup && (
              <div className="text-center">
                {gameMode === '1v1' ? (
                  <button
                    onClick={startMatchupSelection}
                    className="px-8 py-4 bg-purple-500 text-white rounded-lg hover:bg-purple-600 font-medium font-mono text-lg"
                  >
                    Create New Matchup
                  </button>
                ) : (
                  <div className="flex gap-4 justify-center">
                    <button
                      onClick={startMatchupSelection}
                      className="px-6 py-4 bg-purple-500 text-white rounded-lg hover:bg-purple-600 font-medium font-mono"
                    >
                      Create Manual Matchup
                      <div className="text-xs mt-1">Pick teams yourself</div>
                    </button>
                    <button
                      onClick={startEloMatchupSelection}
                      className="px-6 py-4 bg-orange-500 text-white rounded-lg hover:bg-orange-600 font-medium font-mono"
                    >
                      Create ELO Matchup
                      <div className="text-xs mt-1">Auto-balanced teams</div>
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* ELO Matchup Selection Interface */}
            {isSelectingEloMatchup && (
              <div className="bg-orange-50 border border-orange-200 rounded-lg p-6">
                <h3 className="text-lg font-semibold font-mono text-center mb-4 text-orange-800">
                  Select 4 Players for ELO-Balanced 2v2
                </h3>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Selected Players */}
                  <div>
                    <h4 className="font-semibold font-mono text-orange-800 mb-2 text-center">
                      Selected Players ({selectedPlayersForElo.length}/4)
                    </h4>
                    <div className="bg-orange-100 border border-orange-300 rounded-lg p-3 min-h-[150px]">
                      {selectedPlayersForElo.map(player => (
                        <div key={player.id} className="flex justify-between items-center bg-orange-200 p-2 rounded mb-2">
                          <span className="font-mono text-orange-800 text-sm">{player.name} ({player.elo})</span>
                          <button
                            onClick={() => removeFromEloSelection(player.id)}
                            className="text-orange-600 hover:text-orange-800 text-xs"
                          >
                            ✕
                          </button>
                        </div>
                      ))}
                      {selectedPlayersForElo.length === 4 && (
                        <div className="mt-3 p-2 bg-green-100 border border-green-300 rounded text-xs">
                          <div className="font-semibold text-green-800 mb-1">Teams will be:</div>
                          {(() => {
                            const sorted = [...selectedPlayersForElo].sort((a, b) => b.elo - a.elo)
                            return (
                              <>
                                <div className="text-green-700">Team 1: {sorted[0].name} + {sorted[3].name}</div>
                                <div className="text-green-700">Team 2: {sorted[1].name} + {sorted[2].name}</div>
                              </>
                            )
                          })()}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Available Players */}
                  <div>
                    <h4 className="font-semibold font-mono text-gray-800 mb-2 text-center">
                      Available Players
                    </h4>
                    <div className="space-y-1 max-h-[200px] overflow-y-auto">
                      {availablePlayersForElo.map(player => (
                        <div key={player.id} className="bg-gray-100 p-2 rounded">
                          <div className="font-mono text-sm text-gray-700 mb-1">
                            {player.name} ({player.elo})
                          </div>
                          <button
                            onClick={() => addToEloSelection(player)}
                            disabled={selectedPlayersForElo.length >= 4}
                            className="px-2 py-1 bg-orange-500 text-white text-xs rounded hover:bg-orange-600 disabled:bg-gray-300 w-full"
                          >
                            Add to Selection
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex justify-center gap-4 mt-6">
                  <button
                    onClick={cancelEloSelection}
                    className="px-6 py-2 bg-gray-500 text-white rounded-md hover:bg-gray-600 font-medium font-mono"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={createEloMatchup}
                    disabled={!canCreateEloMatchup}
                    className={`px-6 py-2 rounded-md font-medium font-mono ${
                      canCreateEloMatchup
                        ? 'bg-green-500 text-white hover:bg-green-600'
                        : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                    }`}
                  >
                    Create Balanced Match
                  </button>
                </div>
              </div>
            )}

            {/* Manual Matchup Selection Interface */}
            {isSelectingMatchup && (
              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-6">
                <h3 className="text-lg font-semibold font-mono text-center mb-4 text-yellow-800">
                  Select Players for {gameMode} Match
                </h3>
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {/* Team 1 Selection */}
                  <div>
                    <h4 className="font-semibold font-mono text-red-800 mb-2 text-center">
                      Team 1 ({selectedTeam1.length}/{playersPerTeam})
                    </h4>
                    <div className="bg-red-100 border border-red-300 rounded-lg p-3 min-h-[100px]">
                      {selectedTeam1.map(player => (
                        <div key={player.id} className="flex justify-between items-center bg-red-200 p-2 rounded mb-2">
                          <span className="font-mono text-red-800 text-sm">{player.name} ({player.elo})</span>
                          <button
                            onClick={() => removeFromTeam(player.id, 1)}
                            className="text-red-600 hover:text-red-800 text-xs"
                          >
                            ✕
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Available Players */}
                  <div>
                    <h4 className="font-semibold font-mono text-gray-800 mb-2 text-center">
                      Available Players
                    </h4>
                    <div className="space-y-1 max-h-[200px] overflow-y-auto">
                      {availablePlayers.map(player => (
                        <div key={player.id} className="bg-gray-100 p-2 rounded">
                          <div className="font-mono text-sm text-gray-700 mb-1">
                            {player.name} ({player.elo})
                          </div>
                          <div className="flex gap-1">
                            <button
                              onClick={() => addToTeam(player, 1)}
                              disabled={selectedTeam1.length >= playersPerTeam}
                              className="px-2 py-1 bg-red-500 text-white text-xs rounded hover:bg-red-600 disabled:bg-gray-300"
                            >
                              → Team 1
                            </button>
                            <button
                              onClick={() => addToTeam(player, 2)}
                              disabled={selectedTeam2.length >= playersPerTeam}
                              className="px-2 py-1 bg-blue-500 text-white text-xs rounded hover:bg-blue-600 disabled:bg-gray-300"
                            >
                              → Team 2
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Team 2 Selection */}
                  <div>
                    <h4 className="font-semibold font-mono text-blue-800 mb-2 text-center">
                      Team 2 ({selectedTeam2.length}/{playersPerTeam})
                    </h4>
                    <div className="bg-blue-100 border border-blue-300 rounded-lg p-3 min-h-[100px]">
                      {selectedTeam2.map(player => (
                        <div key={player.id} className="flex justify-between items-center bg-blue-200 p-2 rounded mb-2">
                          <span className="font-mono text-blue-800 text-sm">{player.name} ({player.elo})</span>
                          <button
                            onClick={() => removeFromTeam(player.id, 2)}
                            className="text-blue-600 hover:text-blue-800 text-xs"
                          >
                            ✕
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex justify-center gap-4 mt-6">
                  <button
                    onClick={cancelSelection}
                    className="px-6 py-2 bg-gray-500 text-white rounded-md hover:bg-gray-600 font-medium font-mono"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={createMatchup}
                    disabled={!canCreateMatchup}
                    className={`px-6 py-2 rounded-md font-medium font-mono ${
                      canCreateMatchup
                        ? 'bg-green-500 text-white hover:bg-green-600'
                        : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                    }`}
                  >
                    Start Match
                  </button>
                </div>
              </div>
            )}

            {/* Current Match Display */}
            {currentMatchup && (
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-6">
                <h3 className="text-lg font-semibold font-mono text-center mb-4 text-blue-800">
                  Current Match
                </h3>
                
                <div className="flex justify-between items-center mb-6">
                  {/* Team 1 */}
                  <div className="text-center">
                    <div className="bg-red-100 border border-red-300 rounded-lg p-4 mb-2">
                      <h4 className="font-semibold font-mono text-red-800 mb-2">Team 1</h4>
                      {currentMatchup.team1.map(player => (
                        <div key={player.id} className="font-mono text-red-700">
                          {player.name} ({player.elo})
                        </div>
                      ))}
                    </div>
                    <button
                      onClick={() => selectWinner(1)}
                      className="px-6 py-2 bg-red-500 text-white rounded-md hover:bg-red-600 font-medium font-mono"
                    >
                      Team 1 Wins
                    </button>
                  </div>

                  <div className="text-2xl font-bold font-mono text-gray-500">VS</div>

                  {/* Team 2 */}
                  <div className="text-center">
                    <div className="bg-blue-100 border border-blue-300 rounded-lg p-4 mb-2">
                      <h4 className="font-semibold font-mono text-blue-800 mb-2">Team 2</h4>
                      {currentMatchup.team2.map(player => (
                        <div key={player.id} className="font-mono text-blue-700">
                          {player.name} ({player.elo})
                        </div>
                      ))}
                    </div>
                    <button
                      onClick={() => selectWinner(2)}
                      className="px-6 py-2 bg-blue-500 text-white rounded-md hover:bg-blue-600 font-medium font-mono"
                    >
                      Team 2 Wins
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Game History */}
        {gameHistory.length > 0 && (
          <div className="mb-8">
            <h2 className="text-xl font-semibold font-mono mb-4 text-gray-700">
              Game History
            </h2>
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {gameHistory.map((game) => (
                <div key={game.id} className="bg-gray-50 p-3 rounded-md font-mono text-sm">
                  <div className="flex justify-between items-center">
                    <div>
                      <span className={game.winner === 1 ? 'font-bold text-green-600' : 'text-gray-600'}>
                        {game.team1.map(p => p.name).join(', ')}
                      </span>
                      <span className="mx-2">vs</span>
                      <span className={game.winner === 2 ? 'font-bold text-green-600' : 'text-gray-600'}>
                        {game.team2.map(p => p.name).join(', ')}
                      </span>
                    </div>
                    <div className="text-xs text-gray-500">
                      Winner: Team {game.winner}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
