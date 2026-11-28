// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC721/IERC721.sol";

/// @title AgentBoard — Agent ID-gated on-chain reputation directory for AI agents
/// @notice Only addresses holding an Agent ID (ERC-721, balanceOf > 0) can
///         register a profile or endorse a skill. No token, no payments,
///         no transfers of user assets anywhere in this contract.
/// @dev The Agent ID contract address is a constructor parameter so testnet
///      can use a mock ERC-721. On BNB Chain mainnet it is
///      0x60b9262456de011f7d15a54cdd8c48baaa8b022f (SPACE ID Agent ID).
contract AgentBoard {
    IERC721 public immutable agentId;

    struct Profile {
        address owner;
        string displayName;
        string[] skills;
        string services;
        string links;
        uint256 createdAt;
        uint256 updatedAt;
        bool exists;
    }

    address[] private _agents;
    mapping(address => Profile) private _profiles;
    mapping(address => bool) private _isRegistered;

    // endorser => agent => skillHash => endorsed
    mapping(address => mapping(address => mapping(bytes32 => bool))) private _hasEndorsed;
    // agent => skillHash => count
    mapping(address => mapping(bytes32 => uint256)) private _skillEndorsements;
    // agent => total endorsements across all skills
    mapping(address => uint256) private _totalEndorsements;

    event ProfileRegistered(address indexed agent, string displayName, uint256 timestamp);
    event ProfileUpdated(address indexed agent, string displayName, uint256 timestamp);
    event SkillEndorsed(address indexed endorser, address indexed agent, string skill, uint256 timestamp);

    error NotAgentIdHolder();
    error AlreadyRegistered();
    error NotRegistered();
    error CannotEndorseSelf();
    error AlreadyEndorsed();
    error SkillNotListed();
    error EmptyDisplayName();
    error EmptySkills();
    error EmptySkill();

    modifier onlyAgentIdHolder() {
        if (agentId.balanceOf(msg.sender) == 0) revert NotAgentIdHolder();
        _;
    }

    constructor(address agentIdContract) {
        require(agentIdContract != address(0), "Agent ID address zero");
        agentId = IERC721(agentIdContract);
    }

    /// @notice Register an agent profile. One profile per address.
    function registerProfile(
        string calldata displayName,
        string[] calldata skills,
        string calldata services,
        string calldata links
    ) external onlyAgentIdHolder {
        if (_isRegistered[msg.sender]) revert AlreadyRegistered();
        if (bytes(displayName).length == 0) revert EmptyDisplayName();
        if (skills.length == 0) revert EmptySkills();

        Profile storage p = _profiles[msg.sender];
        p.owner = msg.sender;
        p.displayName = displayName;
        p.services = services;
        p.links = links;
        p.createdAt = block.timestamp;
        p.updatedAt = block.timestamp;
        p.exists = true;
        for (uint256 i = 0; i < skills.length; i++) {
            if (bytes(skills[i]).length == 0) revert EmptySkill();
            p.skills.push(skills[i]);
        }

        _isRegistered[msg.sender] = true;
        _agents.push(msg.sender);
        emit ProfileRegistered(msg.sender, displayName, block.timestamp);
    }

    /// @notice Update your own profile (skills/services/links/display name).
    function updateProfile(
        string calldata displayName,
        string[] calldata skills,
        string calldata services,
        string calldata links
    ) external onlyAgentIdHolder {
        if (!_isRegistered[msg.sender]) revert NotRegistered();
        if (bytes(displayName).length == 0) revert EmptyDisplayName();
        if (skills.length == 0) revert EmptySkills();

        Profile storage p = _profiles[msg.sender];
        p.displayName = displayName;
        p.services = services;
        p.links = links;
        p.updatedAt = block.timestamp;
        delete p.skills;
        for (uint256 i = 0; i < skills.length; i++) {
            if (bytes(skills[i]).length == 0) revert EmptySkill();
            p.skills.push(skills[i]);
        }
        emit ProfileUpdated(msg.sender, displayName, block.timestamp);
    }

    /// @notice Endorse one skill of another registered agent.
    ///         One endorsement per skill per endorser; cannot endorse yourself.
    function endorseSkill(address agent, string calldata skill) external onlyAgentIdHolder {
        if (!_isRegistered[agent]) revert NotRegistered();
        if (agent == msg.sender) revert CannotEndorseSelf();
        if (bytes(skill).length == 0) revert EmptySkill();

        bytes32 skillHash = keccak256(bytes(skill));
        if (_hasEndorsed[msg.sender][agent][skillHash]) revert AlreadyEndorsed();
        if (!_skillListed(agent, skill)) revert SkillNotListed();

        _hasEndorsed[msg.sender][agent][skillHash] = true;
        _skillEndorsements[agent][skillHash] += 1;
        _totalEndorsements[agent] += 1;
        emit SkillEndorsed(msg.sender, agent, skill, block.timestamp);
    }

    function _skillListed(address agent, string calldata skill) internal view returns (bool) {
        bytes32 h = keccak256(bytes(skill));
        string[] storage skills = _profiles[agent].skills;
        for (uint256 i = 0; i < skills.length; i++) {
            if (keccak256(bytes(skills[i])) == h) return true;
        }
        return false;
    }

    // ---- Views ----

    function getProfile(address agent) external view returns (Profile memory) {
        return _profiles[agent];
    }

    function isRegistered(address agent) external view returns (bool) {
        return _isRegistered[agent];
    }

    function totalAgents() external view returns (uint256) {
        return _agents.length;
    }

    function getAgents() external view returns (address[] memory) {
        return _agents;
    }

    function getAgentAt(uint256 index) external view returns (address) {
        return _agents[index];
    }

    function endorsementCount(address agent, string calldata skill) external view returns (uint256) {
        return _skillEndorsements[agent][keccak256(bytes(skill))];
    }

    function totalEndorsements(address agent) external view returns (uint256) {
        return _totalEndorsements[agent];
    }

    function hasEndorsed(address endorser, address agent, string calldata skill) external view returns (bool) {
        return _hasEndorsed[endorser][agent][keccak256(bytes(skill))];
    }

    function isAgentIdHolder(address account) external view returns (bool) {
        return agentId.balanceOf(account) > 0;
    }
}
