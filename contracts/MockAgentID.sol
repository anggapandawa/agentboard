// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC721/ERC721.sol";

/// @title MockAgentID — minimal ERC-721 used ONLY on testnet for testing.
/// @notice Stands in for the real SPACE ID Agent ID (BNB mainnet
///         0x60b9262456de011f7d15a54cdd8c48baaa8b022f). Anyone may mint one
///         token per address here so testers can exercise AgentBoard gating.
///         Never deploy this to mainnet; mainnet uses the real Agent ID.
contract MockAgentID is ERC721 {
    uint256 private _nextId = 1;
    mapping(address => bool) private _minted;

    constructor() ERC721("Mock Agent ID", "MOCKAGENTID") {}

    function mint() external returns (uint256 tokenId) {
        require(!_minted[msg.sender], "Already minted");
        _minted[msg.sender] = true;
        tokenId = _nextId++;
        _mint(msg.sender, tokenId);
    }

    function hasMinted(address account) external view returns (bool) {
        return _minted[account];
    }
}
